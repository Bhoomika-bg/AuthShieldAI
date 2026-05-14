/* ================================================================
   ANIMATIONS MODULE
   ================================================================ */

const Animations = {
  activeAnimations: new Map(),
  frameId: null,

  /**
   * Linear easing
   */
  easeLinear(t) {
    return t;
  },

  /**
   * Ease in-out cubic
   */
  easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  },

  /**
   * Ease out cubic
   */
  easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  },

  /**
   * Ease in cubic
   */
  easeInCubic(t) {
    return t * t * t;
  },

  /**
   * Animate property transition
   */
  animateProperty(element, property, startValue, endValue, duration = 300, easing = this.easeInOutCubic) {
    const startTime = performance.now();
    const animationId = generateId();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easing(progress);

      // Interpolate value
      const currentValue = startValue + (endValue - startValue) * easedProgress;

      // Apply to element
      if (property === 'opacity') {
        element.style.opacity = currentValue;
      } else if (property === 'backgroundColor') {
        // Color interpolation (simplified)
        element.style[property] = currentValue;
      } else if (property === 'transform') {
        element.style.transform = currentValue;
      } else {
        element.style[property] = currentValue + 'px';
      }

      // Continue animation
      if (progress < 1) {
        this.activeAnimations.set(animationId, requestAnimationFrame(animate));
      } else {
        this.activeAnimations.delete(animationId);
      }
    };

    // Start animation
    this.activeAnimations.set(animationId, requestAnimationFrame(animate));
    return animationId;
  },

  /**
   * Animate to coordinates (for graphs, etc.)
   */
  animateToCoords(element, startX, startY, endX, endY, duration = 300) {
    const startTime = performance.now();
    const animationId = generateId();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = this.easeInOutCubic(progress);

      const x = startX + (endX - startX) * eased;
      const y = startY + (endY - startY) * eased;

      element.style.transform = `translate(${x}px, ${y}px)`;

      if (progress < 1) {
        this.activeAnimations.set(animationId, requestAnimationFrame(animate));
      } else {
        this.activeAnimations.delete(animationId);
      }
    };

    this.activeAnimations.set(animationId, requestAnimationFrame(animate));
    return animationId;
  },

  /**
   * Fade in element
   */
  fadeIn(element, duration = 300) {
    element.style.opacity = '0';
    element.style.display = 'block';
    return this.animateProperty(element, 'opacity', 0, 1, duration);
  },

  /**
   * Fade out element
   */
  fadeOut(element, duration = 300) {
    return this.animateProperty(element, 'opacity', 1, 0, duration);
  },

  /**
   * Slide in from top
   */
  slideInFromTop(element, distance = 100, duration = 300) {
    element.style.transform = `translateY(-${distance}px)`;
    element.style.opacity = '0';
    return new Promise((resolve) => {
      const animId = this.animateProperty(element, 'opacity', 0, 1, duration);
      // Also animate transform
      const startTime = performance.now();
      const frameAnimate = (currentTime) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = this.easeOutCubic(progress);
        const translateY = -distance + distance * eased;
        element.style.transform = `translateY(${translateY}px)`;
        
        if (progress < 1) {
          requestAnimationFrame(frameAnimate);
        } else {
          element.style.transform = 'translateY(0)';
          resolve();
        }
      };
      requestAnimationFrame(frameAnimate);
    });
  },

  /**
   * Slide in from left
   */
  slideInFromLeft(element, distance = 100, duration = 300) {
    element.style.transform = `translateX(-${distance}px)`;
    element.style.opacity = '0';
    return new Promise((resolve) => {
      const startTime = performance.now();
      const frameAnimate = (currentTime) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = this.easeOutCubic(progress);
        
        const translateX = -distance + distance * eased;
        element.style.transform = `translateX(${translateX}px)`;
        element.style.opacity = progress;
        
        if (progress < 1) {
          requestAnimationFrame(frameAnimate);
        } else {
          element.style.transform = 'translateX(0)';
          element.style.opacity = '1';
          resolve();
        }
      };
      requestAnimationFrame(frameAnimate);
    });
  },

  /**
   * Pulse animation (scale effect)
   */
  pulse(element, scaleFactor = 1.1, duration = 300) {
    const startTime = performance.now();
    const animationId = generateId();
    let forwardTime = true;

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = (elapsed % duration) / duration;
      const eased = forwardTime 
        ? this.easeInOutCubic(progress)
        : this.easeInOutCubic(1 - progress);

      const scale = 1 + (scaleFactor - 1) * eased;
      element.style.transform = `scale(${scale})`;

      this.activeAnimations.set(animationId, requestAnimationFrame(animate));
    };

    this.activeAnimations.set(animationId, requestAnimationFrame(animate));
    return animationId;
  },

  /**
   * Stop animation
   */
  stopAnimation(animationId) {
    if (this.activeAnimations.has(animationId)) {
      cancelAnimationFrame(this.activeAnimations.get(animationId));
      this.activeAnimations.delete(animationId);
      return true;
    }
    return false;
  },

  /**
   * Stop all animations
   */
  stopAllAnimations() {
    this.activeAnimations.forEach((frameId) => {
      cancelAnimationFrame(frameId);
    });
    this.activeAnimations.clear();
  },

  /**
   * Smooth number counter (for KPI updates)
   */
  countUp(element, startValue, endValue, duration = 1000) {
    const startTime = performance.now();
    const animationId = generateId();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = this.easeOutCubic(progress);

      const currentValue = Math.floor(startValue + (endValue - startValue) * eased);
      element.textContent = currentValue.toLocaleString();

      if (progress < 1) {
        this.activeAnimations.set(animationId, requestAnimationFrame(animate));
      } else {
        element.textContent = endValue.toLocaleString();
        this.activeAnimations.delete(animationId);
      }
    };

    this.activeAnimations.set(animationId, requestAnimationFrame(animate));
    return animationId;
  }
};

// Export
window.Animations = Animations;
