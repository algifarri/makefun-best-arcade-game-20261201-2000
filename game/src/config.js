// VOIDBLOOM — every tuning number in one place.
// The arena is a fixed logical 1280x720 field; the canvas scales to the window.
export const CFG = {
  W: 1280,
  H: 720,
  HUD_H: 64,

  PLAYER_RADIUS: 14,
  PLAYER_ACCEL: 2600,
  PLAYER_MAX_SPEED: 360,
  PLAYER_FRICTION: 5.2,
  FIRE_INTERVAL: 0.14,
  BULLET_SPEED: 760,
  BULLET_RADIUS: 5,
  BULLET_LIFE: 0.9,

  DASH_SPEED: 980,
  DASH_TIME: 0.16,
  DASH_COOLDOWN: 1.6,

  START_LIVES: 3,
  MAX_LIVES: 5,
  RESPAWN_INVULN: 2.2,

  COMBO_WINDOW: 3.0,
  COMBO_MAX: 8,
  BRAVE_RANGE: 150,
  BRAVE_BONUS: 0.5,

  WAVE_BANNER_TIME: 2.2,
  WAVE_CLEAR_BONUS: 250,
  SPAWN_INTERVAL_BASE: 0.85,
  SPAWN_INTERVAL_MIN: 0.34,

  // Score paid per kill, before the combo multiplier and the brave bonus.
  SCORE: { drifter: 100, dart: 150, splitter: 200, shard: 60, weaver: 250 },
  // Enemy body radius by kind.
  RADIUS: { drifter: 22, dart: 16, splitter: 28, shard: 11, weaver: 24 },
  // Enemy contact damage is always one ship; speeds scale with the wave.
  SPEED: { drifter: 62, dart: 95, splitter: 46, shard: 175, weaver: 55 },
  ENEMY_BULLET_SPEED: 135,
  WEAVER_FIRE_INTERVAL: 2.4,

  PICKUP_MAGNET_RANGE: 130,
  PICKUP_COLLECT_RANGE: 26,
  POLLEN_SCORE: 25,
  HEART_DROP_CHANCE: 0.05,
  STAR_DROP_CHANCE: 0.04,
  RAPID_TIME: 6,
};
