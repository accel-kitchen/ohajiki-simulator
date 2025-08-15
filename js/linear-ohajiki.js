class LinearOhajiki {
    constructor(x, y, color, material = 'light') {
        this.x = x;
        this.y = 300; // 1次元制約: 常にY=300
        this.radius = 15;
        this.minRadius = 8;
        this.maxRadius = 40;
        this.color = color;
        this.material = material;
        this.calculateMass();
        this.isSelected = false;
        this.isDragging = false;
        this.isEditMode = false;
        this.isResizing = false;
        this.isDirty = true;
        this.vx = 0; // X方向の速度のみ
        this.vy = 0; // 常に0
        this.restitution = 0.8;
        this.dragStartX = 0;
        this.dragStartY = 0;
        this.resizeStartRadius = 0;
    }

    static getMaterialProperties() {
        return {
            light: { density: 1.2, color: null, name: '軽' },
            medium: { density: 2.7, color: '#C0C0C0', name: '中' },
            heavy: { density: 8.96, color: '#B87333', name: '重' }
        };
    }

    calculateMass() {
        const materials = LinearOhajiki.getMaterialProperties();
        const volume = (4/3) * Math.PI * Math.pow(this.radius, 2);
        const density = materials[this.material] ? materials[this.material].density : 1.2;
        this.mass = volume * density * 0.001;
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
        // Y方向は常に0
        this.vy = 0;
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
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.stroke();
        
        if (this.isEditMode) {
            this.drawEditInfo(ctx);
        }
        
        ctx.restore();
    }

    getMaterialColor() {
        const weightColors = this.getWeightBasedColors();
        return weightColors[this.material] || (this.color === 'red' ? '#e74c3c' : '#3498db');
    }
    
    getWeightBasedColors() {
        if (this.color === 'red') {
            return {
                light: '#ff9999',
                medium: '#e74c3c',
                heavy: '#c0392b'
            };
        } else if (this.color === 'blue') {
            return {
                light: '#85c1e9',
                medium: '#3498db',
                heavy: '#2874a6'
            };
        }
        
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
        
        const materials = LinearOhajiki.getMaterialProperties();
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
        const distance = Math.abs(dx);
        
        if (distance > 5) {
            this.drawTrajectoryPrediction(ctx, dx);
        }
    }

    drawTrajectoryPrediction(ctx, forceX) {
        const maxDistance = 100;
        const clampedForceX = Math.max(-maxDistance, Math.min(maxDistance, forceX));
        
        const friction = 0.98;
        const forceMultiplier = 0.3;
        
        let vx = clampedForceX * forceMultiplier;
        
        const trajectoryPoints = [];
        let simX = this.x;
        const deltaTime = 0.016;
        const maxSteps = 180;
        const minVelocity = 0.5;
        
        for (let step = 0; step < maxSteps; step++) {
            if (Math.abs(vx) < minVelocity) break;
            
            simX += vx * deltaTime * 60;
            vx *= friction;
            
            if (step % 3 === 0) {
                trajectoryPoints.push({ x: simX, y: 300 });
            }
        }
        
        if (trajectoryPoints.length > 1) {
            ctx.save();
            
            ctx.strokeStyle = 'rgba(231, 76, 60, 0.7)';
            ctx.lineWidth = 2;
            ctx.setLineDash([3, 3]);
            
            ctx.beginPath();
            ctx.moveTo(this.x, 300);
            for (let point of trajectoryPoints) {
                ctx.lineTo(point.x, point.y);
            }
            ctx.stroke();
            
            ctx.fillStyle = 'rgba(231, 76, 60, 0.8)';
            for (let i = 0; i < trajectoryPoints.length; i += 6) {
                const point = trajectoryPoints[i];
                const radius = Math.max(1, 3 - (i / trajectoryPoints.length) * 2);
                ctx.beginPath();
                ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
                ctx.fill();
            }
            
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
        
        if (!this.isEditMode) {
            const dx = this.x - mouseX;
            const clampedDx = Math.max(-100, Math.min(100, dx));
            
            this.vx = clampedDx * forceMultiplier * 0.01;
            this.vy = 0; // Y方向の速度は常に0
        }
        
        this.isDragging = false;
        this.isSelected = false;
    }

    updateResize(mouseX, mouseY) {
        if (!this.isResizing) return;
        
        const dx = mouseX - this.dragStartX;
        const newRadius = this.resizeStartRadius + dx * 0.5;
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
        // Y位置は300に固定
        this.y = 300;
        other.x -= normalX * separation;
        other.y = 300;
        
        // X方向の速度のみ処理
        const relativeVelocityX = this.vx - other.vx;
        const relativeSpeed = relativeVelocityX * normalX;
        
        if (relativeSpeed > 0) return;
        
        const restitution = this.restitution || 0.8;
        const impulse = (1 + restitution) * relativeSpeed / (this.mass + other.mass);
        
        this.vx -= impulse * other.mass * normalX;
        other.vx += impulse * this.mass * normalX;
        
        // Y方向の速度は常に0に保持
        this.vy = 0;
        other.vy = 0;
    }

    checkBoundary(canvasWidth, canvasHeight) {
        if (this.x - this.radius < 0 || this.x + this.radius > canvasWidth) {
            return true;
        }
        return false;
    }
}