class LinearPhysicsEngine {
    constructor() {
        this.FRICTION = 0.93;
        this.MAX_FORCE = 2000;
        this.RESTITUTION = 0.8;
        this.MIN_VELOCITY = 0.5;
        this.FORCE_MULTIPLIER = 30;
    }

    updatePosition(ohajiki, deltaTime) {
        if (ohajiki.isEditMode || ohajiki.isDragging) return;

        // X方向の位置更新のみ
        ohajiki.x += ohajiki.vx * deltaTime * 60;
        // Y位置は変更しない（1次元のため）

        // 摩擦を適用（X方向のみ）
        ohajiki.vx *= this.FRICTION;
        
        // Y方向の速度は常に0
        ohajiki.vy = 0;

        // 最小速度以下になったら完全に停止
        if (Math.abs(ohajiki.vx) < this.MIN_VELOCITY) {
            ohajiki.vx = 0;
        }

        ohajiki.isDirty = true;
    }

    handleAllCollisions(ohajikis) {
        for (let i = 0; i < ohajikis.length; i++) {
            for (let j = i + 1; j < ohajikis.length; j++) {
                if (ohajikis[i].checkCollision(ohajikis[j])) {
                    ohajikis[i].resolveCollision(ohajikis[j]);
                }
            }
        }

        // 境界での反射（X方向のみ）
        for (let ohajiki of ohajikis) {
            this.handleBoundaryCollision(ohajiki, 800, 400);
        }
    }

    handleBoundaryCollision(ohajiki, canvasWidth, canvasHeight) {
        // Y方向はY=300に固定（1次元制約）
        const fixedY = 300;
        const tolerance = 10; // Y方向の許容範囲

        if (Math.abs(ohajiki.y - fixedY) > tolerance) {
            ohajiki.y = fixedY;
        }
        
        ohajiki.vy = 0; // Y方向速度は常に0
    }

    removeOutOfBounds(ohajikis, canvasWidth, canvasHeight) {
        return ohajikis.filter(ohajiki => {
            // X方向の境界のみチェック
            return ohajiki.x >= -ohajiki.radius && 
                   ohajiki.x <= canvasWidth + ohajiki.radius;
        });
    }

    isSystemAtRest(ohajikis) {
        for (let ohajiki of ohajikis) {
            if (Math.abs(ohajiki.vx) > this.MIN_VELOCITY) {
                return false;
            }
        }
        return true;
    }

    getTotalKineticEnergy(ohajikis) {
        let totalEnergy = 0;
        for (let ohajiki of ohajikis) {
            // X方向の運動エネルギーのみ計算
            const velocity = Math.abs(ohajiki.vx);
            totalEnergy += 0.5 * ohajiki.mass * velocity * velocity;
        }
        return totalEnergy;
    }
}