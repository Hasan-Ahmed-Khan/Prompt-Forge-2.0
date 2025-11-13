/**
 * Error Recovery Service
 * Automatic error recovery with fallback mechanisms
 */

class ErrorRecoveryService {
  constructor(errorHandler) {
    this.errorHandler = errorHandler;
    this.recoveryAttempts = new Map();
    this.maxRetries = 3;
    this.retryDelay = 1000; // ms
  }

  /**
   * Attempt automatic recovery
   */
  async attemptRecovery(error, context = {}) {
    const errorKey = this.getErrorKey(error, context);
    const attempts = this.recoveryAttempts.get(errorKey) || 0;

    if (attempts >= this.maxRetries) {
      return {
        success: false,
        message: 'Maximum recovery attempts reached',
        requiresUserAction: true,
      };
    }

    // Increment attempt counter
    this.recoveryAttempts.set(errorKey, attempts + 1);

    // Get recovery strategies
    const { recovery } = await this.errorHandler.handleError(error, context);

    if (!recovery || !recovery.strategies || recovery.strategies.length === 0) {
      return {
        success: false,
        message: 'No recovery strategies available',
        requiresUserAction: true,
      };
    }

    // Try automatic strategies first
    const automaticStrategies = recovery.strategies.filter(s => s.automatic);

    for (const strategy of automaticStrategies) {
      try {
        const result = await strategy.action();
        
        if (result.success) {
          // Reset attempt counter on success
          this.recoveryAttempts.delete(errorKey);
          
          return {
            success: true,
            strategy: strategy.id,
            message: result.message,
            data: result.data,
          };
        }
      } catch (recoveryError) {
        // Continue to next strategy
        console.error(`Recovery strategy ${strategy.id} failed:`, recoveryError);
      }
    }

    // If no automatic strategy worked, return manual strategies
    const manualStrategies = recovery.strategies.filter(s => !s.automatic);

    return {
      success: false,
      message: 'Automatic recovery failed',
      requiresUserAction: true,
      strategies: manualStrategies,
      recommendedStrategy: recovery.recommendedStrategy,
    };
  }

  /**
   * Execute recovery strategy
   */
  async executeStrategy(strategyId, error, context = {}) {
    const { recovery } = await this.errorHandler.handleError(error, context);
    const strategy = recovery.strategies.find(s => s.id === strategyId);

    if (!strategy) {
      throw new Error(`Strategy ${strategyId} not found`);
    }

    try {
      const result = await strategy.action();
      
      if (result.success) {
        // Reset attempt counter
        const errorKey = this.getErrorKey(error, context);
        this.recoveryAttempts.delete(errorKey);
      }

      return result;
    } catch (error) {
      return {
        success: false,
        message: `Strategy execution failed: ${error.message}`,
        error,
      };
    }
  }

  /**
   * Retry operation with exponential backoff
   */
  async retryWithBackoff(operation, maxRetries = 3, baseDelay = 1000) {
    let lastError;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        
        if (attempt < maxRetries - 1) {
          const delay = baseDelay * Math.pow(2, attempt);
          await this.sleep(delay);
        }
      }
    }

    throw lastError;
  }

  /**
   * Get error key for tracking attempts
   */
  getErrorKey(error, context) {
    return `${error.constructor.name}:${error.code}:${JSON.stringify(context)}`;
  }

  /**
   * Reset recovery attempts
   */
  resetAttempts(error, context) {
    const errorKey = this.getErrorKey(error, context);
    this.recoveryAttempts.delete(errorKey);
  }

  /**
   * Clear all recovery attempts
   */
  clearAllAttempts() {
    this.recoveryAttempts.clear();
  }

  /**
   * Get recovery statistics
   */
  getStatistics() {
    return {
      activeAttempts: this.recoveryAttempts.size,
      attempts: Array.from(this.recoveryAttempts.entries()).map(([key, count]) => ({
        key,
        count,
      })),
    };
  }

  /**
   * Sleep helper
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = ErrorRecoveryService;
