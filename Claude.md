# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Conversation Guidelines

- 常に日本語で会話する
- ultrathinkで思考プロセスを明確化

## Development Commands

### Running the Application
```bash
# Start local HTTP server for testing
python3 -m http.server 8000
# Then open http://localhost:8000 in browser
```

### Testing and Debugging
```javascript
// Browser console commands for debugging
enableDebug()           // Enable debug overlay with physics info
disableDebug()          // Disable debug overlay  
getGameInfo()           // Display current game state and material analysis
addRandomOhajiki(5)     // Add 5 random ohajikis
clearAllOhajikis()      // Remove all ohajikis (with confirmation)
```

## Architecture Overview

### Core Classes and Responsibilities

**PhysicsEngine (js/physics.js)**
- Centralized physics constants: FRICTION, MAX_FORCE, RESTITUTION, MIN_VELOCITY, FORCE_MULTIPLIER
- Material-aware mass calculations and collision dynamics
- Performance optimization with spatial partitioning concepts

**Ohajiki (js/ohajiki.js)**
- Dual-mode interaction: normal (physics) and edit mode
- Material system with density-based mass calculation (plastic, aluminum, copper)
- Size adjustment with visual feedback and constraints (8-40px radius)
- Advanced rendering with material-specific colors and edit UI

**GameManager (js/game.js)**
- Split mouse event handling: left-click for physics, right-click for editing
- Edit mode state management with visual feedback
- Integration of physics simulation and editing workflows

**UIManager (js/ui.js)**
- Real-time physics parameter adjustment via sliders
- Material selection interface during edit mode
- Debug overlay with material distribution analysis

### Critical Mouse Interaction System

**Left-Click Workflow**
- `handleMouseDown(e.button === 0)` → select and start drag for physics
- `handleMouseMove` → visual trajectory preview
- `handleMouseUp(e.button === 0)` → apply force via `endDrag()` if not in edit mode

**Right-Click Workflow** 
- `handleRightMouseDown(e.button === 2)` → enter edit mode OR start resize if already editing
- `handleMouseMove` → update resize via `updateResize()` if in resize state
- `handleRightMouseUp(e.button === 2)` → end resize operation
- Material buttons rendered in edit mode respond to left-click

### Material System Architecture

**Material Properties**
```javascript
static getMaterialProperties() {
    return {
        plastic: { density: 1.2, color: null, name: 'プラスチック' },
        aluminum: { density: 2.7, color: '#C0C0C0', name: 'アルミ' },
        copper: { density: 8.96, color: '#B87333', name: '銅' }
    };
}
```

**Mass Calculation**
- Volume: `(4/3) * π * radius³`
- Mass: `volume * material.density * 0.001`
- Real-time recalculation on size or material change

### Edit Mode Visual System

**State Indicators**
- Orange dashed outline (`#f39c12`) indicates edit mode
- Real-time info display: material name, radius, mass
- Material selection buttons with visual feedback

**UI Components**
- Three material buttons positioned below ohajiki during edit
- Button states: selected (filled with material color) vs unselected (white with colored border)
- Hit detection for button clicks via `getMaterialButtonAt(x, y)`

### Physics Integration Patterns

**Centralized Parameter Management**
All physics constants flow: `PhysicsEngine` → `GameManager` → `Ohajiki` methods
```javascript
// Example parameter passing
ohajiki.endDrag(pos.x, pos.y, this.physics.MAX_FORCE, this.physics.FORCE_MULTIPLIER);
ohajiki.update(deltaTime, this.physics.MIN_VELOCITY);
```

**Performance Optimization**
- `isDirty` flag system for selective rendering
- `isAtRest` state tracking to skip physics calculations
- Automatic animation stop when system reaches equilibrium

### Common Modification Patterns

**Adding New Materials**
1. Update `getMaterialProperties()` static method in Ohajiki class
2. Add corresponding button in `drawMaterialButtons()`
3. Update button layout calculations in `getMaterialButtonAt()`

**Adjusting Edit Mode UI**
- Button positioning: calculated relative to ohajiki center
- Button size: `buttonWidth = 40, buttonHeight = 20`
- Spacing and total width calculations for centering

**Physics Parameter Tuning**
- Use browser console or UI sliders for real-time adjustment
- Material density affects collision outcomes significantly
- Size constraints prevent physics instability (min: 8px, max: 40px)

### State Management Flow

**Edit Mode Transitions**
1. Right-click → `enterEditMode()` → set `isEditMode = true`
2. Edit operations (resize/material change)
3. ESC key or outside click → `exitEditMode()` → cleanup state

**Collision Detection Integration**
- Size changes immediately update collision radius
- Material changes affect mass and collision response
- No collision processing during resize operations