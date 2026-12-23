<template>
  <div class="dust-background" aria-hidden="true">
    <div class="dust-background-layer dust-background-far"></div>
    <div class="dust-background-layer dust-background-near"></div>
  </div>
</template>

<style scoped>
/* Behind everything in the closest stacking context, but over its background. */
.dust-background {
  position: absolute;
  z-index: -1;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

/*
 * Reaches one repetition of the pattern further than the screen, so moving by one repetition shows no edge or seam.
 *
 * Provisional: Q11. The budget is 60 fps and less than 2 ms of main-thread work per frame, on a mid-range laptop with
 * integrated graphics. That is not measured yet, because no machine is chosen. The specs only make sure that the
 * animations of this screen need no repaint, and that only the clocks change while the game waits.
 */
.dust-background-layer {
  position: absolute;
  inset: 0 -640px -640px 0;
  background-size: 640px 640px;
  animation: dust-background-drift 150s linear infinite;
}

.dust-background-far {
  background-image:
    radial-gradient(circle at 80px 120px, #ffd9c4 0 1px, transparent 2px),
    radial-gradient(circle at 310px 60px, #ffd9c4 0 1px, transparent 2px),
    radial-gradient(circle at 520px 260px, #ffd9c4 0 1px, transparent 2px),
    radial-gradient(circle at 210px 380px, #ffd9c4 0 1px, transparent 2px),
    radial-gradient(circle at 430px 520px, #ffd9c4 0 1px, transparent 2px),
    radial-gradient(circle at 40px 560px, #ffd9c4 0 1px, transparent 2px);
  opacity: .4;
}

.dust-background-near {
  background-image:
    radial-gradient(circle at 150px 220px, #ffc7a6 0 1.5px, transparent 4px),
    radial-gradient(circle at 470px 120px, #ffc7a6 0 2px, transparent 5px),
    radial-gradient(circle at 590px 430px, #ffc7a6 0 1.5px, transparent 4px),
    radial-gradient(circle at 290px 570px, #ffc7a6 0 2px, transparent 5px);
  opacity: .3;
  animation-duration: 85s;
}

@keyframes dust-background-drift {
  to {
    transform: translate(-640px, -640px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .dust-background-layer {
    animation: none;
  }
}
</style>
