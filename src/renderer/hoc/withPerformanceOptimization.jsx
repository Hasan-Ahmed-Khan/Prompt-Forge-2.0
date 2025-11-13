/**
 * Higher-Order Component for Performance Optimization
 * Wraps components with performance enhancements
 */

import React, { memo, useCallback, useMemo } from 'react';
import { shallowEqual } from '../utils/performanceOptimization';

/**
 * HOC that adds performance optimizations to components
 */
export function withPerformanceOptimization(Component, options = {}) {
  const {
    memoize = true,
    compareProps = shallowEqual,
    displayName = Component.displayName || Component.name || 'Component',
  } = options;

  const OptimizedComponent = (props) => {
    return <Component {...props} />;
  };

  OptimizedComponent.displayName = `withPerformanceOptimization(${displayName})`;

  // Apply memoization if enabled
  if (memoize) {
    return memo(OptimizedComponent, compareProps);
  }

  return OptimizedComponent;
}

/**
 * HOC for lazy loading components
 */
export function withLazyLoad(Component, options = {}) {
  const {
    fallback = <div>Loading...</div>,
    displayName = Component.displayName || Component.name || 'Component',
  } = options;

  const LazyComponent = React.lazy(() => Promise.resolve({ default: Component }));

  const LazyLoadedComponent = (props) => {
    return (
      <React.Suspense fallback={fallback}>
        <LazyComponent {...props} />
      </React.Suspense>
    );
  };

  LazyLoadedComponent.displayName = `withLazyLoad(${displayName})`;

  return LazyLoadedComponent;
}

/**
 * HOC for virtualized lists
 */
export function withVirtualization(Component, options = {}) {
  const {
    itemHeight = 50,
    overscan = 3,
    displayName = Component.displayName || Component.name || 'Component',
  } = options;

  const VirtualizedComponent = ({ items, ...props }) => {
    const [scrollTop, setScrollTop] = React.useState(0);
    const [containerHeight, setContainerHeight] = React.useState(600);
    const containerRef = React.useRef(null);

    React.useEffect(() => {
      if (containerRef.current) {
        setContainerHeight(containerRef.current.clientHeight);
      }
    }, []);

    const visibleRange = useMemo(() => {
      const start = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
      const end = Math.min(
        items.length,
        Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
      );
      return { start, end };
    }, [scrollTop, containerHeight, items.length]);

    const visibleItems = useMemo(() => {
      return items.slice(visibleRange.start, visibleRange.end).map((item, index) => ({
        ...item,
        index: visibleRange.start + index,
      }));
    }, [items, visibleRange]);

    const handleScroll = useCallback((e) => {
      setScrollTop(e.target.scrollTop);
    }, []);

    const totalHeight = items.length * itemHeight;
    const offsetY = visibleRange.start * itemHeight;

    return (
      <div
        ref={containerRef}
        style={{ height: '100%', overflow: 'auto' }}
        onScroll={handleScroll}
      >
        <div style={{ height: totalHeight, position: 'relative' }}>
          <div style={{ transform: `translateY(${offsetY}px)` }}>
            <Component items={visibleItems} {...props} />
          </div>
        </div>
      </div>
    );
  };

  VirtualizedComponent.displayName = `withVirtualization(${displayName})`;

  return VirtualizedComponent;
}

/**
 * HOC for debounced updates
 */
export function withDebounce(Component, delay = 300) {
  const displayName = Component.displayName || Component.name || 'Component';

  const DebouncedComponent = (props) => {
    const [debouncedProps, setDebouncedProps] = React.useState(props);

    React.useEffect(() => {
      const handler = setTimeout(() => {
        setDebouncedProps(props);
      }, delay);

      return () => {
        clearTimeout(handler);
      };
    }, [props]);

    return <Component {...debouncedProps} />;
  };

  DebouncedComponent.displayName = `withDebounce(${displayName})`;

  return DebouncedComponent;
}

/**
 * HOC for error boundaries
 */
export function withErrorBoundary(Component, options = {}) {
  const {
    fallback = <div>Something went wrong</div>,
    onError = console.error,
    displayName = Component.displayName || Component.name || 'Component',
  } = options;

  class ErrorBoundary extends React.Component {
    constructor(props) {
      super(props);
      this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
      return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
      onError(error, errorInfo);
    }

    render() {
      if (this.state.hasError) {
        if (typeof fallback === 'function') {
          return fallback(this.state.error);
        }
        return fallback;
      }

      return <Component {...this.props} />;
    }
  }

  ErrorBoundary.displayName = `withErrorBoundary(${displayName})`;

  return ErrorBoundary;
}

/**
 * HOC for intersection observer (lazy rendering)
 */
export function withIntersectionObserver(Component, options = {}) {
  const {
    threshold = 0.1,
    rootMargin = '50px',
    fallback = null,
    displayName = Component.displayName || Component.name || 'Component',
  } = options;

  const IntersectionObserverComponent = (props) => {
    const [isVisible, setIsVisible] = React.useState(false);
    const ref = React.useRef(null);

    React.useEffect(() => {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.disconnect();
          }
        },
        { threshold, rootMargin }
      );

      if (ref.current) {
        observer.observe(ref.current);
      }

      return () => {
        observer.disconnect();
      };
    }, []);

    return (
      <div ref={ref}>
        {isVisible ? <Component {...props} /> : fallback}
      </div>
    );
  };

  IntersectionObserverComponent.displayName = `withIntersectionObserver(${displayName})`;

  return IntersectionObserverComponent;
}

/**
 * Compose multiple HOCs
 */
export function compose(...hocs) {
  return (Component) => {
    return hocs.reduceRight((acc, hoc) => hoc(acc), Component);
  };
}

/**
 * HOC for performance monitoring
 */
export function withPerformanceMonitoring(Component, componentName) {
  const displayName = componentName || Component.displayName || Component.name || 'Component';

  const MonitoredComponent = (props) => {
    const renderCount = React.useRef(0);
    const renderTimes = React.useRef([]);

    React.useEffect(() => {
      renderCount.current++;
    });

    const startTime = performance.now();

    const result = <Component {...props} />;

    const endTime = performance.now();
    const renderTime = endTime - startTime;
    renderTimes.current.push(renderTime);

    // Keep only last 10 render times
    if (renderTimes.current.length > 10) {
      renderTimes.current.shift();
    }

    // Log performance metrics in development
    if (process.env.NODE_ENV === 'development') {
      const avgRenderTime = renderTimes.current.reduce((a, b) => a + b, 0) / renderTimes.current.length;
      
      if (renderTime > 16) { // Slower than 60fps
        console.warn(
          `[Performance] ${displayName} render took ${renderTime.toFixed(2)}ms ` +
          `(avg: ${avgRenderTime.toFixed(2)}ms, count: ${renderCount.current})`
        );
      }
    }

    return result;
  };

  MonitoredComponent.displayName = `withPerformanceMonitoring(${displayName})`;

  return MonitoredComponent;
}

export default {
  withPerformanceOptimization,
  withLazyLoad,
  withVirtualization,
  withDebounce,
  withErrorBoundary,
  withIntersectionObserver,
  withPerformanceMonitoring,
  compose,
};
