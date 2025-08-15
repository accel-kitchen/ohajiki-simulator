class PhysicsEngine {
    constructor() {
        this.FRICTION = 0.93;
        this.MAX_FORCE = 4000;
        this.RESTITUTION = 0.8;
        this.MIN_VELOCITY = 0.1;
        this.FORCE_MULTIPLIER = 30.0;
    }
    
    applyForce(ohajiki, forceX, forceY) {
        const force = Math.sqrt(forceX * forceX + forceY * forceY);
        if (force > this.MAX_FORCE) {
            const scale = this.MAX_FORCE / force;
            forceX *= scale;
            forceY *= scale;
        }
        
        ohajiki.vx += forceX / ohajiki.mass;
        ohajiki.vy += forceY / ohajiki.mass;
    }
    
    handleCollision(ohajiki1, ohajiki2) {
        if (!ohajiki1.checkCollision(ohajiki2)) return false;
        
        ohajiki1.resolveCollision(ohajiki2);
        return true;
    }
    
    applyFriction(ohajiki) {
        ohajiki.vx *= this.FRICTION;
        ohajiki.vy *= this.FRICTION;
        
        if (Math.abs(ohajiki.vx) < this.MIN_VELOCITY) {
            ohajiki.vx = 0;
        }
        if (Math.abs(ohajiki.vy) < this.MIN_VELOCITY) {
            ohajiki.vy = 0;
        }
    }
    
    checkBoundary(ohajiki, canvasWidth, canvasHeight) {
        return ohajiki.checkBoundary(canvasWidth, canvasHeight);
    }
    
    updatePosition(ohajiki, deltaTime) {
        ohajiki.update(deltaTime, this.MIN_VELOCITY);
        ohajiki.applyFriction(this.FRICTION);
    }
    
    handleAllCollisions(ohajikis) {
        for (let i = 0; i < ohajikis.length; i++) {
            for (let j = i + 1; j < ohajikis.length; j++) {
                this.handleCollision(ohajikis[i], ohajikis[j]);
            }
        }
    }
    
    removeOutOfBounds(ohajikis, canvasWidth, canvasHeight) {
        return ohajikis.filter(ohajiki => !this.checkBoundary(ohajiki, canvasWidth, canvasHeight));
    }
    
    getTotalKineticEnergy(ohajikis) {
        return ohajikis.reduce((total, ohajiki) => {
            const speed = Math.sqrt(ohajiki.vx * ohajiki.vx + ohajiki.vy * ohajiki.vy);
            return total + 0.5 * ohajiki.mass * speed * speed;
        }, 0);
    }
    
    isSystemAtRest(ohajikis, threshold = 0.1) {
        return this.getTotalKineticEnergy(ohajikis) < threshold;
    }
}