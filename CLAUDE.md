# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A p5.js-based tank battle game ("坦克大战") with 5 levels, power-ups, and enemy AI. The game is played on a 20x15 grid with various tile types (walls, steel, grass, base).

## Development Workflow

This is a simple p5.js project with no build system or package manager. Development involves direct editing of source files:

### Running the Project
```bash
# Option 1: uv (recommended)
uv run python -m http.server 8000

# Option 2: Node.js
npx http-server

# Option 3: Python (built-in)
python -m http.server 8000

# Then open http://localhost:8000
```

### Development Cycle
1. Edit source files directly (sketch.js, style.css, index.html)
2. Refresh browser to see changes
3. No compilation or build step required

### Testing
- Manual testing by playing the game
- No automated test framework configured
- Test by running the game and verifying functionality

## Architecture

### Game State Machine

The game uses a single `gameState` variable with these states:
- `start` - Title screen, press Enter to begin
- `playing` - Main game loop
- `paused` - Game paused (ESC to resume)
- `levelComplete` - Level finished, auto-advance after 2s
- `gameOver` - Game over, press Enter to restart
- `showHelp` - End game help screen (after Level 5)

### Main Game Loop (draw function)

When `gameState === 'playing'`, the loop executes in order:
1. `handleInput()` - Process WASD movement
2. `trySpawnEnemy()` - Spawn enemies up to `MAX_ENEMIES_ON_SCREEN` (5)
3. `player.update()` - Handle power-up expiration
4. `updateEnemies()` - Enemy AI movement and shooting
5. `updateBullets()` - Move bullets/rockets
6. `updateItems()` - Animate power-up items
7. `updateEffects()` - Explosion and laser effects
8. `checkCollisions()` - All collision detection
9. `drawGameElements()` - Render everything

### Class Hierarchy

```
BaseTank (abstract)
├── PlayerTank
└── EnemyTank

Bullet
└── Rocket (extends Bullet, has area damage)

Item
ExplosionEffect
LaserEffect
```

### Weapon System

Players collect star items (`I` tiles in maps) to get random power-ups:
- **Normal Bullet** - Default, max 2 on screen
- **Rocket** - Area damage, destroys walls in radius
- **Laser** - Pierces through enemies and destroys walls in line

Power-ups last 5 seconds (`POWERUP_DURATION`).

### Level Difficulty Scaling

| Level | Enemies | Enemy Speed | Enemy Shoot CD |
|-------|---------|-------------|----------------|
| 1-3   | 3/5/7   | 1.0         | 1500-3000ms    |
| 4     | 7       | 1.5         | 1500-3000ms    |
| 5     | 9       | 1.5         | 800-1800ms     |

### Map Tiles

| Symbol | Type          | Description                           |
|--------|---------------|---------------------------------------|
| `S`    | STEEL         | Indestructible wall                   |
| `W`    | WALL          | Destructible wall (broken by bullets) |
| `G`    | GRASS         | Visual only, tanks can pass through  |
| `B`    | BASE          | Player base - game over if destroyed  |
| `I`    | Star Item     | Power-up pickup                       |
| `E`    | Empty         | Walkable space                        |

### Key Constants

- `GRID_WIDTH = 20`, `GRID_HEIGHT = 15`, `TILE_SIZE = 32`
- `TANK_SPEED = 2`, `ENEMY_SPEED = 1`, `BULLET_SPEED = 5`
- `MAX_LEVEL = 5`, `MAX_LIVES = 3`
- `ENEMY_SPAWN_DELAY = 2800ms`, `MAX_ENEMIES_ON_SCREEN = 5`

### Level 5 Checkpoint

If the player dies on Level 5 and restarts, the game resumes from Level 5 (not Level 1). This is tracked via `gameOverLevel` variable.

### File Structure

- `index.html` - Entry point, loads p5.js library and sketch.js
- `sketch.js` - All game logic (~1415 lines)
- `style.css` - Styling
- `tank11.png`, `tank22.png` - Tank sprites
- `help.png` - End game help image
- `*.wav` - Sound effects (fire, explosion, moving, win, lose, xray, rocket)