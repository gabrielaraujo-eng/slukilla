(function (root) {
  'use strict';

  const ACTIONS = Object.freeze([
    'left',
    'right',
    'jump',
    'dash',
    'light',
    'heavy',
    'low',
    'grab',
    'block',
  ]);
  const HISTORY_LENGTH = 4;
  const CONTEXT_LENGTH = 8;
  const INPUT_SIZE = ACTIONS.length * HISTORY_LENGTH + CONTEXT_LENGTH;
  const HIDDEN_SIZE = 24;
  const LEARNING_RATE = 0.035;
  const WEIGHT_DECAY = 0.0001;
  const STORAGE_KEY = 'slukilla-mahoraga-neural-v1';

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, Number.isFinite(value) ? value : 0));
  }

  function resolveStorage(storage) {
    if (storage !== undefined) return storage;
    try {
      return root.localStorage || null;
    } catch (_) {
      return null;
    }
  }

  function createModel() {
    const inputScale = Math.sqrt(6 / (INPUT_SIZE + HIDDEN_SIZE));
    const outputScale = Math.sqrt(6 / (HIDDEN_SIZE + ACTIONS.length));
    return {
      samples: 0,
      w1: Array.from(
        { length: INPUT_SIZE * HIDDEN_SIZE },
        () => (Math.random() * 2 - 1) * inputScale,
      ),
      b1: Array(HIDDEN_SIZE).fill(0),
      w2: Array.from(
        { length: HIDDEN_SIZE * ACTIONS.length },
        () => (Math.random() * 2 - 1) * outputScale,
      ),
      b2: Array(ACTIONS.length).fill(0),
    };
  }

  function validWeights(values, length) {
    return (
      Array.isArray(values) &&
      values.length === length &&
      values.every(Number.isFinite)
    );
  }

  function loadModel(storage) {
    const fresh = createModel();
    if (!storage) return fresh;
    try {
      const saved = JSON.parse(storage.getItem(STORAGE_KEY) || 'null');
      if (
        !saved ||
        saved.version !== 1 ||
        !Number.isFinite(saved.samples) ||
        saved.samples < 0
      )
        return fresh;
      if (
        !validWeights(saved.w1, INPUT_SIZE * HIDDEN_SIZE) ||
        !validWeights(saved.b1, HIDDEN_SIZE) ||
        !validWeights(saved.w2, HIDDEN_SIZE * ACTIONS.length) ||
        !validWeights(saved.b2, ACTIONS.length)
      )
        return fresh;
      return {
        samples: Math.floor(saved.samples),
        w1: saved.w1,
        b1: saved.b1,
        w2: saved.w2,
        b2: saved.b2,
      };
    } catch (_) {
      return fresh;
    }
  }

  function createBrain(storageArgument) {
    const storage = resolveStorage(storageArgument);
    const model = loadModel(storage);
    let history = [];
    let unsavedSamples = 0;

    function buildInput(context) {
      const input = Array(INPUT_SIZE).fill(0);
      for (
        let slot = 0;
        slot < Math.min(HISTORY_LENGTH, history.length);
        slot++
      ) {
        const actionIndex = ACTIONS.indexOf(history[history.length - 1 - slot]);
        if (actionIndex >= 0) input[slot * ACTIONS.length + actionIndex] = 1;
      }

      const state = context || {};
      const values = [
        clamp(state.distance, 0, 1),
        clamp(state.relativeX, -1, 1),
        clamp(state.playerHealth, 0, 1),
        clamp(state.opponentHealth, 0, 1),
        state.playerGrounded ? 1 : 0,
        state.playerBlocking ? 1 : 0,
        state.playerDashing ? 1 : 0,
        clamp(state.closingSpeed, -1, 1),
      ];
      values.forEach((value, index) => {
        input[HISTORY_LENGTH * ACTIONS.length + index] = value;
      });
      return input;
    }

    function forward(input) {
      const hidden = Array(HIDDEN_SIZE).fill(0);
      for (let h = 0; h < HIDDEN_SIZE; h++) {
        let sum = model.b1[h];
        const offset = h * INPUT_SIZE;
        for (let i = 0; i < INPUT_SIZE; i++)
          sum += model.w1[offset + i] * input[i];
        hidden[h] = Math.tanh(sum);
      }

      const logits = Array(ACTIONS.length).fill(0);
      for (let action = 0; action < ACTIONS.length; action++) {
        let sum = model.b2[action];
        const offset = action * HIDDEN_SIZE;
        for (let h = 0; h < HIDDEN_SIZE; h++)
          sum += model.w2[offset + h] * hidden[h];
        logits[action] = sum;
      }

      const maximum = Math.max(...logits);
      const probabilities = logits.map((value) => Math.exp(value - maximum));
      const total = probabilities.reduce((sum, value) => sum + value, 0) || 1;
      return {
        hidden,
        probabilities: probabilities.map((value) => value / total),
      };
    }

    function train(input, target) {
      const result = forward(input);
      const outputDelta = result.probabilities.map(
        (probability, index) => probability - (index === target ? 1 : 0),
      );
      const hiddenDelta = Array(HIDDEN_SIZE).fill(0);

      for (let h = 0; h < HIDDEN_SIZE; h++) {
        let error = 0;
        for (let action = 0; action < ACTIONS.length; action++) {
          error += outputDelta[action] * model.w2[action * HIDDEN_SIZE + h];
        }
        hiddenDelta[h] = error * (1 - result.hidden[h] * result.hidden[h]);
      }

      for (let action = 0; action < ACTIONS.length; action++) {
        const offset = action * HIDDEN_SIZE;
        for (let h = 0; h < HIDDEN_SIZE; h++) {
          const index = offset + h;
          const gradient = clamp(outputDelta[action] * result.hidden[h], -2, 2);
          model.w2[index] -=
            LEARNING_RATE * (gradient + WEIGHT_DECAY * model.w2[index]);
        }
        model.b2[action] -= LEARNING_RATE * clamp(outputDelta[action], -2, 2);
      }

      for (let h = 0; h < HIDDEN_SIZE; h++) {
        const offset = h * INPUT_SIZE;
        for (let i = 0; i < INPUT_SIZE; i++) {
          const index = offset + i;
          const gradient = clamp(hiddenDelta[h] * input[i], -2, 2);
          model.w1[index] -=
            LEARNING_RATE * (gradient + WEIGHT_DECAY * model.w1[index]);
        }
        model.b1[h] -= LEARNING_RATE * clamp(hiddenDelta[h], -2, 2);
      }
    }

    function flush() {
      if (!storage) return;
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, ...model }));
        unsavedSamples = 0;
      } catch (_) {
        // A rede continua funcionando na memória mesmo se o navegador bloquear o armazenamento.
      }
    }

    function observe(action, context) {
      const target = ACTIONS.indexOf(action);
      if (target < 0) return model.samples;
      train(buildInput(context), target);
      model.samples += 1;
      history.push(action);
      if (history.length > HISTORY_LENGTH) history.shift();
      unsavedSamples += 1;
      if (unsavedSamples >= 4) flush();
      return model.samples;
    }

    function predict(context) {
      const probabilities = forward(buildInput(context)).probabilities;
      let best = 0;
      for (let index = 1; index < probabilities.length; index++) {
        if (probabilities[index] > probabilities[best]) best = index;
      }
      return {
        action: ACTIONS[best],
        confidence: probabilities[best],
        samples: model.samples,
      };
    }

    function resetSequence() {
      history = [];
    }

    return {
      actions: ACTIONS,
      observe,
      predict,
      resetSequence,
      flush,
      get samples() {
        return model.samples;
      },
    };
  }

  const brain = createBrain();
  root.MahoragaBrain = brain;
  if (typeof root.addEventListener === 'function') {
    root.addEventListener('pagehide', () => brain.flush());
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { createBrain, actions: ACTIONS, storageKey: STORAGE_KEY };
  }
})(typeof window !== 'undefined' ? window : globalThis);
