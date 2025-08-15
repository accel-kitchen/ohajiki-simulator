class Ohajiki {
    constructor(x, y, color = 'red') {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.radius = 15;
        this.minRadius = 8;
        this.maxRadius = 40;
        this.color = color;
        this.material = 'light';
        this.calculateMass();
        this.isSelected = false;
        this.isDragging = false;
        this.isEditMode = false;
        this.isResizing = false;
        this.dragStartX = 0;
        this.dragStartY = 0;
        this.resizeStartRadius = 15;
        this.isAtRest = true;
        this.isDirty = true;
    }
    
    update(deltaTime, minVelocity = 0.1) {
        const wasAtRest = this.isAtRest;
        const oldX = this.x;
        const oldY = this.y;
        
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;
        
        this.checkStopVelocity(minVelocity);
        
        this.isAtRest = (this.vx === 0 && this.vy === 0);
        this.isDirty = !wasAtRest || !this.isAtRest || (oldX !== this.x || oldY !== this.y);
    }
    
    checkStopVelocity(minVelocity) {
        if (Math.abs(this.vx) < minVelocity && Math.abs(this.vy) < minVelocity) {
            this.vx = 0;
            this.vy = 0;
        }
    }
    
    static getMaterialProperties() {
        return {
            light: { density: 1.2, color: null, name: '軽' },
            medium: { density: 2.7, color: '#C0C0C0', name: '中' },
            heavy: { density: 8.96, color: '#B87333', name: '重' }
        };
    }
    
    calculateMass() {
        const materials = Ohajiki.getMaterialProperties();
        const volume = (4/3) * Math.PI * Math.pow(this.radius, 2);
        this.mass = volume * materials[this.material].density * 0.001;
    }
    
    setMaterial(material) {
        this.material = material;
        this.calculateMass();
        this.isDirty = true;
    }
    
    setRadius(newRadius) {
        this.radius = Math.max(this.minRadius, Math.min(this.maxRadius, newRadius));
        this.calculateMass();
        this.isDirty = true;
    }
    
    applyFriction(frictionValue = 0.98) {
        this.vx *= frictionValue;
        this.vy *= frictionValue;
    }
    
    draw(ctx) {
        ctx.save();
        
        if (this.isEditMode) {
            ctx.strokeStyle = '#f39c12';
            ctx.lineWidth = 4;
            ctx.setLineDash([8, 4]);
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius + 8, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
        } else if (this.isSelected) {
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius + 5, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        const materialColor = this.getMaterialColor();
        ctx.fillStyle = materialColor;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.beginPath();
        ctx.arc(this.x - this.radius * 0.3, this.y - this.radius * 0.3, this.radius * 0.2, 0, Math.PI * 2);
        ctx.fill();
        
        if (this.isEditMode) {
            this.drawEditInfo(ctx);
        }
        
        ctx.restore();
    }
    
    getMaterialColor() {
        // 重さに応じた色の濃淡を決定
        const weightColors = this.getWeightBasedColors();
        return weightColors[this.material] || (this.color === 'red' ? '#e74c3c' : '#3498db');
    }
    
    getWeightBasedColors() {
        if (this.color === 'red') {
            return {
                light: '#ff9999',    // 薄い赤
                medium: '#e74c3c',   // 通常の赤
                heavy: '#c0392b'     // 濃い赤
            };
        } else if (this.color === 'blue') {
            return {
                light: '#85c1e9',    // 薄い青
                medium: '#3498db',   // 通常の青
                heavy: '#2874a6'     // 濃い青
            };
        }
        
        // デフォルト（その他の色の場合）
        return {
            light: this.color,
            medium: this.color,
            heavy: this.color
        };
    }
    
    drawEditInfo(ctx) {
        ctx.fillStyle = '#2c3e50';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        
        const materials = Ohajiki.getMaterialProperties();
        const info = `${materials[this.material].name} r:${this.radius.toFixed(0)} m:${this.mass.toFixed(2)}`;
        
        ctx.fillText(info, this.x, this.y - this.radius - 15);
        
        this.drawMaterialButtons(ctx);
    }
    
    drawMaterialButtons(ctx) {
        const weightColors = this.getWeightBasedColors();
        const materials = [
            { key: 'light', name: '軽', color: weightColors.light },
            { key: 'medium', name: '中', color: weightColors.medium },
            { key: 'heavy', name: '重', color: weightColors.heavy }
        ];
        
        const buttonWidth = 40;
        const buttonHeight = 20;
        const buttonSpacing = 5;
        const totalWidth = materials.length * buttonWidth + (materials.length - 1) * buttonSpacing;
        const startX = this.x - totalWidth / 2;
        const buttonY = this.y + this.radius + 25;
        
        for (let i = 0; i < materials.length; i++) {
            const material = materials[i];
            const buttonX = startX + i * (buttonWidth + buttonSpacing);
            
            ctx.save();
            
            if (this.material === material.key) {
                ctx.fillStyle = material.color;
                ctx.strokeStyle = '#2c3e50';
                ctx.lineWidth = 3;
            } else {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
                ctx.strokeStyle = material.color;
                ctx.lineWidth = 2;
            }
            
            ctx.fillRect(buttonX, buttonY, buttonWidth, buttonHeight);
            ctx.strokeRect(buttonX, buttonY, buttonWidth, buttonHeight);
            
            ctx.fillStyle = this.material === material.key ? 'white' : '#2c3e50';
            ctx.font = '10px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(material.name, buttonX + buttonWidth/2, buttonY + 14);
            
            ctx.restore();
        }
    }
    
    getMaterialButtonAt(x, y) {
        if (!this.isEditMode) return null;
        
        const materials = ['light', 'medium', 'heavy'];
        const buttonWidth = 40;
        const buttonHeight = 20;
        const buttonSpacing = 5;
        const totalWidth = materials.length * buttonWidth + (materials.length - 1) * buttonSpacing;
        const startX = this.x - totalWidth / 2;
        const buttonY = this.y + this.radius + 25;
        
        if (y >= buttonY && y <= buttonY + buttonHeight) {
            for (let i = 0; i < materials.length; i++) {
                const buttonX = startX + i * (buttonWidth + buttonSpacing);
                if (x >= buttonX && x <= buttonX + buttonWidth) {
                    return materials[i];
                }
            }
        }
        
        return null;
    }
    
    drawDragLine(ctx, mouseX, mouseY) {
        if (!this.isDragging) return;
        
        const dx = this.x - mouseX;
        const dy = this.y - mouseY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 5) {
            // 軌道予測を描画
            this.drawTrajectoryPrediction(ctx, dx, dy);
        }
    }

    drawTrajectoryPrediction(ctx, forceX, forceY) {
        const maxDistance = 100;
        const distance = Math.sqrt(forceX * forceX + forceY * forceY);
        const clampedDistance = Math.min(distance, maxDistance);
        
        // 力を正規化してクランプ
        const normalizedFx = (forceX / distance) * clampedDistance;
        const normalizedFy = (forceY / distance) * clampedDistance;
        
        // 物理定数（PhysicsEngineと同じ値を使用）
        const friction = 0.98;
        const forceMultiplier = 0.3;
        
        // 初期速度を計算
        let vx = normalizedFx * forceMultiplier;
        let vy = normalizedFy * forceMultiplier;
        
        // 軌道点を計算
        const trajectoryPoints = [];
        let simX = this.x;
        let simY = this.y;
        const deltaTime = 0.016; // 60FPS相当
        const maxSteps = 180; // 約3秒分
        const minVelocity = 0.5; // 最小速度閾値
        
        for (let step = 0; step < maxSteps; step++) {
            // 速度が十分小さくなったら停止
            const speed = Math.sqrt(vx * vx + vy * vy);
            if (speed < minVelocity) break;
            
            // 位置を更新
            simX += vx * deltaTime * 60;
            simY += vy * deltaTime * 60;
            
            // 摩擦を適用
            vx *= friction;
            vy *= friction;
            
            // 一定間隔で点を記録（描画性能のため）
            if (step % 3 === 0) {
                trajectoryPoints.push({ x: simX, y: simY });
            }
        }
        
        // 軌道を描画
        if (trajectoryPoints.length > 1) {
            ctx.save();
            
            // 軌道線を描画
            ctx.strokeStyle = 'rgba(231, 76, 60, 0.7)';
            ctx.lineWidth = 2;
            ctx.setLineDash([3, 3]);
            
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            for (let point of trajectoryPoints) {
                ctx.lineTo(point.x, point.y);
            }
            ctx.stroke();
            
            // 軌道上の点を描画
            ctx.fillStyle = 'rgba(231, 76, 60, 0.8)';
            for (let i = 0; i < trajectoryPoints.length; i += 6) {
                const point = trajectoryPoints[i];
                const radius = Math.max(1, 3 - (i / trajectoryPoints.length) * 2);
                ctx.beginPath();
                ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
                ctx.fill();
            }
            
            // 最終予測位置を特別に描画
            if (trajectoryPoints.length > 0) {
                const finalPoint = trajectoryPoints[trajectoryPoints.length - 1];
                ctx.strokeStyle = '#e74c3c';
                ctx.lineWidth = 2;
                ctx.setLineDash([]);
                ctx.beginPath();
                ctx.arc(finalPoint.x, finalPoint.y, 6, 0, Math.PI * 2);
                ctx.stroke();
            }
            
            ctx.restore();
        }
    }
    
    isPointInside(x, y) {
        const dx = this.x - x;
        const dy = this.y - y;
        return Math.sqrt(dx * dx + dy * dy) <= this.radius;
    }
    
    startDrag(mouseX, mouseY) {
        if (this.isEditMode) {
            this.isResizing = true;
            this.resizeStartRadius = this.radius;
        } else {
            this.isDragging = true;
        }
        this.dragStartX = mouseX;
        this.dragStartY = mouseY;
    }
    
    enterEditMode() {
        this.isEditMode = true;
        this.isSelected = false;
        this.isDirty = true;
    }
    
    exitEditMode() {
        this.isEditMode = false;
        this.isResizing = false;
        this.isDirty = true;
    }
    
    endDrag(mouseX, mouseY, maxForce, forceMultiplier) {
        if (this.isResizing) {
            this.isResizing = false;
            return;
        }
        
        if (!this.isDragging) return;
        
        // 編集モード中は弾かない
        if (!this.isEditMode) {
            const dx = this.x - mouseX;
            const dy = this.y - mouseY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance > 5) {
                const force = Math.min(distance * forceMultiplier, maxForce);
                const normalizedX = dx / distance;
                const normalizedY = dy / distance;
                
                this.vx = normalizedX * force;
                this.vy = normalizedY * force;
            }
        }
        
        this.isDragging = false;
        this.isSelected = false;
    }
    
    updateResize(mouseX, mouseY) {
        if (!this.isResizing) return;
        
        const dx = mouseX - this.dragStartX;
        const dy = mouseY - this.dragStartY;
        const dragDistance = Math.sqrt(dx * dx + dy * dy);
        const sensitivity = 0.2;
        
        const deltaRadius = dragDistance * sensitivity * (dx > 0 ? 1 : -1);
        const newRadius = this.resizeStartRadius + deltaRadius;
        
        this.setRadius(newRadius);
    }
    
    checkCollision(other) {
        const dx = this.x - other.x;
        const dy = this.y - other.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < (this.radius + other.radius);
    }
    
    resolveCollision(other) {
        const dx = this.x - other.x;
        const dy = this.y - other.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance === 0) return;
        
        const normalX = dx / distance;
        const normalY = dy / distance;
        
        const overlap = this.radius + other.radius - distance;
        const separation = overlap / 2;
        
        this.x += normalX * separation;
        this.y += normalY * separation;
        other.x -= normalX * separation;
        other.y -= normalY * separation;
        
        const relativeVelocityX = this.vx - other.vx;
        const relativeVelocityY = this.vy - other.vy;
        const relativeSpeed = relativeVelocityX * normalX + relativeVelocityY * normalY;
        
        if (relativeSpeed > 0) return;
        
        const restitution = this.restitution || 0.8;
        const impulse = (1 + restitution) * relativeSpeed / (this.mass + other.mass);
        
        this.vx -= impulse * other.mass * normalX;
        this.vy -= impulse * other.mass * normalY;
        other.vx += impulse * this.mass * normalX;
        other.vy += impulse * this.mass * normalY;
    }
    
    checkBoundary(canvasWidth, canvasHeight) {
        if (this.x - this.radius < 0 || this.x + this.radius > canvasWidth ||
            this.y - this.radius < 0 || this.y + this.radius > canvasHeight) {
            return true;
        }
        return false;
    }
}