/**
 * Test Script for Modular Architecture Integration
 * Run this in the browser console to validate the integration
 */

// Test function to validate all systems are working
function validateModularIntegration() {
  console.log("🧪 Running Modular Architecture Integration Tests...");
  
  const results = {
    gameStateManager: false,
    modalManager: false,
    functionRegistry: false,
    eventSystem: false,
    memoryLeakPrevention: false,
    backwardCompatibility: false
  };
  
  // Test 1: GameStateManager
  try {
    if (window.gameStateManager) {
      const state = window.gameStateManager.getState();
      console.log("✅ GameStateManager: Working", state);
      results.gameStateManager = true;
    } else {
      console.log("❌ GameStateManager: Not found");
    }
  } catch (error) {
    console.log("❌ GameStateManager: Error", error);
  }
  
  // Test 2: ModalManager
  try {
    if (window.modalManager) {
      // Test modal creation
      const testModal = window.modalManager.create('test-validation', {
        title: 'Validation Test',
        content: '<p>Testing modal system...</p>',
        options: { showCloseButton: true }
      });
      
      // Clean up immediately
      setTimeout(() => {
        window.modalManager.close('test-validation');
      }, 100);
      
      console.log("✅ ModalManager: Working");
      results.modalManager = true;
    } else {
      console.log("❌ ModalManager: Not found");
    }
  } catch (error) {
    console.log("❌ ModalManager: Error", error);
  }
  
  // Test 3: Function Registry
  try {
    if (window.debugModular && window.debugModular.getFunctions) {
      const functionInfo = window.debugModular.getFunctions();
      console.log("✅ Function Registry: Working", functionInfo);
      results.functionRegistry = true;
    } else {
      console.log("❌ Function Registry: Not found");
    }
  } catch (error) {
    console.log("❌ Function Registry: Error", error);
  }
  
  // Test 4: Event System
  try {
    if (window.gameStateManager) {
      let eventFired = false;
      
      // Test event listener
      window.gameStateManager.on('testEvent', () => {
        eventFired = true;
      });
      
      // Trigger event
      window.gameStateManager.emit('testEvent', { test: true });
      
      if (eventFired) {
        console.log("✅ Event System: Working");
        results.eventSystem = true;
      } else {
        console.log("❌ Event System: Events not firing");
      }
    } else {
      console.log("❌ Event System: GameStateManager not available");
    }
  } catch (error) {
    console.log("❌ Event System: Error", error);
  }
  
  // Test 5: Memory Leak Prevention
  try {
    if (window.gameStateManager) {
      const initialModalCount = window.gameStateManager.getState('activeModals').size;
      
      // Create and close a modal
      const modal = window.modalManager.create('memory-test', {
        content: '<p>Memory test</p>'
      });
      
      const afterCreateCount = window.gameStateManager.getState('activeModals').size;
      
      window.modalManager.close('memory-test');
      
      const afterCloseCount = window.gameStateManager.getState('activeModals').size;
      
      if (afterCreateCount > initialModalCount && afterCloseCount === initialModalCount) {
        console.log("✅ Memory Leak Prevention: Working");
        results.memoryLeakPrevention = true;
      } else {
        console.log("❌ Memory Leak Prevention: Modal count mismatch");
      }
    } else {
      console.log("❌ Memory Leak Prevention: Cannot test without GameStateManager");
    }
  } catch (error) {
    console.log("❌ Memory Leak Prevention: Error", error);
  }
  
  // Test 6: Backward Compatibility
  try {
    // Test that key functions are still globally available
    const criticalFunctions = ['initGame', 'showMessage', 'saveGame', 'loadGame'];
    let compatibilityScore = 0;
    
    criticalFunctions.forEach(funcName => {
      if (typeof window[funcName] === 'function') {
        compatibilityScore++;
      } else {
        console.log(`⚠️ Missing function: ${funcName}`);
      }
    });
    
    if (compatibilityScore === criticalFunctions.length) {
      console.log("✅ Backward Compatibility: All critical functions available");
      results.backwardCompatibility = true;
    } else {
      console.log(`❌ Backward Compatibility: ${compatibilityScore}/${criticalFunctions.length} functions available`);
    }
  } catch (error) {
    console.log("❌ Backward Compatibility: Error", error);
  }
  
  // Summary
  const passedTests = Object.values(results).filter(r => r).length;
  const totalTests = Object.keys(results).length;
  
  console.log(`\n📊 Integration Test Results: ${passedTests}/${totalTests} tests passed`);
  
  if (passedTests === totalTests) {
    console.log("🎉 All tests passed! Modular architecture is working correctly.");
  } else {
    console.log("⚠️ Some tests failed. Check the issues above.");
  }
  
  return results;
}

// Performance test
function testPerformance() {
  console.log("⚡ Running Performance Tests...");
  
  // Test function lookup speed
  const start = performance.now();
  
  for (let i = 0; i < 1000; i++) {
    // Test accessing functions through new system vs old system
    const func1 = window.showMessage;
    const func2 = window.gameStateManager;
  }
  
  const end = performance.now();
  console.log(`⚡ Function access test: ${end - start}ms for 1000 operations`);
  
  // Test modal creation/destruction speed
  const modalStart = performance.now();
  
  for (let i = 0; i < 10; i++) {
    const modal = window.modalManager.create(`perf-test-${i}`, {
      content: `<p>Performance test ${i}</p>`
    });
    window.modalManager.close(`perf-test-${i}`);
  }
  
  const modalEnd = performance.now();
  console.log(`⚡ Modal lifecycle test: ${modalEnd - modalStart}ms for 10 modals`);
}

// Make test functions globally available
window.validateModularIntegration = validateModularIntegration;
window.testPerformance = testPerformance;

console.log("🧪 Modular Architecture Test Suite loaded!");
console.log("Run validateModularIntegration() to test the integration");
console.log("Run testPerformance() to test performance");
console.log("Access debugModular for debugging helpers");
