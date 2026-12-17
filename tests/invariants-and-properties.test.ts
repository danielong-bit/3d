/**
 * Formal Invariants, Counterexample Regression & Property-Based Test Suite
 * + Live Performance Verification against Pre-Optimization Baselines.
 *
 * Run with: npm test (tsx tests/invariants-and-properties.test.ts)
 */
import { installHeadlessShims, reportAndExit } from './harness.utils';

// Install Node DOM & localStorage shims BEFORE dynamically importing src/ modules
installHeadlessShims();

const { runEngineInvariants } = await import('./engine-invariants.suite');
const { runStateInvariants } = await import('./state-invariants.suite');
const { runSaveInvariants } = await import('./save-invariants.suite');
const { runWorldInvariants } = await import('./world-invariants.suite');

runEngineInvariants();
runStateInvariants();
runSaveInvariants();
runWorldInvariants();

const { runVisualInvariants } = await import('./visual.suite');
runVisualInvariants();

reportAndExit();
