class UIManager {
    constructor(gameManager) {
        this.game = gameManager;
        this.initializeUI();
    }
    
    initializeUI() {
        this.resetButton = document.getElementById('reset');
        this.undoButton = document.getElementById('undo');
        this.toggleParamsButton = document.getElementById('toggle-params');
        this.physicsPanel = document.getElementById('physics-panel');
        
        this.frictionSlider = document.getElementById('friction-slider');
        this.forceSlider = document.getElementById('force-slider');
        this.restitutionSlider = document.getElementById('restitution-slider');
        this.sensitivitySlider = document.getElementById('sensitivity-slider');
        
        this.exampleSelect = document.getElementById('example-select');
        this.loadExampleButton = document.getElementById('load-example');
        this.weightButtons = document.querySelectorAll('.weight-btn');
        
        this.selectedWeight = 'light';
        this.setupEventListeners();
    }
    
    setupEventListeners() {
        this.resetButton.addEventListener('click', () => {
            this.handleReset();
        });
        
        this.undoButton.addEventListener('click', () => {
            this.handleUndo();
        });
        
        this.toggleParamsButton.addEventListener('click', () => {
            this.togglePhysicsPanel();
        });
        
        this.frictionSlider.addEventListener('input', (e) => {
            this.updateFriction(parseFloat(e.target.value));
        });
        
        this.forceSlider.addEventListener('input', (e) => {
            this.updateMaxForce(parseInt(e.target.value));
        });
        
        this.restitutionSlider.addEventListener('input', (e) => {
            this.updateRestitution(parseFloat(e.target.value));
        });
        
        this.sensitivitySlider.addEventListener('input', (e) => {
            this.updateSensitivity(parseFloat(e.target.value));
        });

        this.loadExampleButton.addEventListener('click', () => {
            this.handleLoadExample();
        });

        this.weightButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.handleWeightSelection(e.target);
            });
        });
    }
    
    
    handleReset() {
        if (confirm('ゲームをリセットしますか？')) {
            this.game.reset();
            this.updateUndoButton();
        }
    }
    
    handleUndo() {
        if (this.game.undo()) {
            this.showMessage('操作を取り消しました');
        } else {
            this.showMessage('取り消せる操作がありません');
        }
        this.updateUndoButton();
    }
    
    updateUndoButton() {
        if (this.undoButton) {
            this.undoButton.disabled = !this.game.canUndo();
        }
    }
    
    showMessage(message, duration = 3000) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message-popup';
        messageDiv.textContent = message;
        messageDiv.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background-color: #2c3e50;
            color: white;
            padding: 10px 20px;
            border-radius: 5px;
            z-index: 1000;
            font-weight: bold;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
        `;
        
        document.body.appendChild(messageDiv);
        
        setTimeout(() => {
            if (messageDiv.parentNode) {
                messageDiv.parentNode.removeChild(messageDiv);
            }
        }, duration);
    }
    
    showInstructions() {
        const instructions = `
        操作方法：
        1. おはじきをクリックして選択
        2. ドラッグして弾く方向と強さを設定
        3. マウスを離すとおはじきが弾かれます
        4. 赤・青ボタンで追加するおはじきの色を選択
        5. 「おはじき追加」で新しいおはじきを追加
        6. フィールドから出たおはじきは消えます
        `;
        
        this.showMessage(instructions.trim(), 5000);
    }
    
    enableDebugMode() {
        if (!this.debugInfo) {
            this.debugInfo = document.createElement('div');
            this.debugInfo.id = 'debug-info';
            this.debugInfo.style.cssText = `
                position: fixed;
                top: 10px;
                right: 10px;
                background-color: rgba(0, 0, 0, 0.8);
                color: white;
                padding: 10px;
                border-radius: 5px;
                font-family: monospace;
                font-size: 12px;
                z-index: 1000;
            `;
            document.body.appendChild(this.debugInfo);
            
            this.updateDebugInfo();
            this.debugInterval = setInterval(() => this.updateDebugInfo(), 100);
        }
    }
    
    disableDebugMode() {
        if (this.debugInfo && this.debugInfo.parentNode) {
            this.debugInfo.parentNode.removeChild(this.debugInfo);
            this.debugInfo = null;
        }
        if (this.debugInterval) {
            clearInterval(this.debugInterval);
            this.debugInterval = null;
        }
    }
    
    updateDebugInfo() {
        if (!this.debugInfo) return;
        
        const count = this.game.getOhajikiCount();
        const energy = this.game.physics.getTotalKineticEnergy(this.game.ohajikis);
        const isMoving = this.game.isMoving();
        
        this.debugInfo.innerHTML = `
            <div>おはじき総数: ${count.total}</div>
            <div>赤: ${count.red} 青: ${count.blue}</div>
            <div>運動エネルギー: ${energy.toFixed(2)}</div>
            <div>状態: ${isMoving ? '動作中' : '静止'}</div>
            <div>アニメーション: ${this.game.isAnimating ? 'ON' : 'OFF'}</div>
        `;
    }
    
    togglePhysicsPanel() {
        this.physicsPanel.classList.toggle('hidden');
    }
    
    updateFriction(value) {
        this.game.physics.FRICTION = value;
        document.getElementById('friction-value').textContent = value.toFixed(2);
    }
    
    updateMaxForce(value) {
        this.game.physics.MAX_FORCE = value;
        document.getElementById('force-value').textContent = value;
    }
    
    updateRestitution(value) {
        this.game.physics.RESTITUTION = value;
        document.getElementById('restitution-value').textContent = value.toFixed(2);
        
        this.game.ohajikis.forEach(ohajiki => {
            ohajiki.restitution = value;
        });
    }
    
    updateSensitivity(value) {
        this.game.physics.FORCE_MULTIPLIER = value;
        document.getElementById('sensitivity-value').textContent = value;
    }

    async handleLoadExample() {
        const selectedFile = this.exampleSelect.value;
        if (!selectedFile) {
            this.showMessage('例題を選択してください', 2000);
            return;
        }

        try {
            const result = await this.game.loadFromJSON(selectedFile);
            if (result.success) {
                this.showMessage(`${result.data.title} を読み込みました`, 3000);
            } else {
                this.showMessage('例題の読み込みに失敗しました', 3000);
            }
        } catch (error) {
            console.error('例題読み込みエラー:', error);
            this.showMessage('例題の読み込み中にエラーが発生しました', 3000);
        }
    }

    handleWeightSelection(selectedBtn) {
        this.weightButtons.forEach(btn => btn.classList.remove('active'));
        selectedBtn.classList.add('active');
        this.selectedWeight = selectedBtn.dataset.weight;
        
        console.log(`重さ選択: ${this.selectedWeight}`);
        this.showMessage(`重さ「${selectedBtn.textContent}」を選択しました`, 1500);
    }

    getSelectedWeight() {
        return this.selectedWeight;
    }
}