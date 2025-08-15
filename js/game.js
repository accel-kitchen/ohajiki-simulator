class GameManager {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.ohajikis = [];
        this.physics = new PhysicsEngine();
        this.selectedColor = 'red';
        this.selectedOhajiki = null;
        this.editModeOhajiki = null;
        this.mouseX = 0;
        this.mouseY = 0;
        this.isAnimating = false;
        this.lastTime = 0;
        this.uiManager = null; // UIManager参照を保存
        
        // カーリング関連の設定
        this.target = {
            centerX: this.canvas.width - 200,
            centerY: this.canvas.height / 2,
            innerRadius: 50,
            middleRadius: 100,
            outerRadius: 150
        };
        
        // 発射エリアの設定
        this.launchArea = {
            x: 110,
            y: this.canvas.height / 2 - 100,
            width: 160,
            height: 200,
            launchPointX: 180,
            launchPointY: this.canvas.height / 2
        };
        
        // 動的発射位置
        this.currentLaunchY = this.launchArea.launchPointY;
        
        // ゲーム状態管理
        this.gameState = {
            currentTeam: 'red',
            redShots: 0,
            blueShots: 0,
            maxShotsPerTeam: 3,
            redScore: 0,        // ラウンドスコア
            blueScore: 0,       // ラウンドスコア
            redTotalScore: 0,   // 総合スコア
            blueTotalScore: 0,  // 総合スコア
            roundNumber: 1,     // ラウンド数
            isGameActive: true,
            gameEnded: false
        };
        
        // 履歴管理
        this.gameHistory = [];
        this.maxHistorySize = 20;
        
        this.initializeEventListeners();
        // カーリングゲームは空の状態から開始
    }
    
    setUIManager(uiManager) {
        this.uiManager = uiManager;
    }
    
    initializeEventListeners() {
        this.canvas.addEventListener('mousedown', (e) => {
            if (e.button === 0) { // 左クリック
                this.handleMouseDown(e);
            } else if (e.button === 2) { // 右クリック
                this.handleRightMouseDown(e);
            }
        });
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => {
            if (e.button === 0) { // 左クリック
                this.handleMouseUp(e);
            } else if (e.button === 2) { // 右クリック
                this.handleRightMouseUp(e);
            }
        });
        this.canvas.addEventListener('mouseleave', (e) => this.handleMouseLeave(e));
        this.canvas.addEventListener('contextmenu', (e) => this.handleRightClick(e));
        
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        window.addEventListener('resize', () => this.handleResize());
    }
    
    getMousePosition(e) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    }
    
    handleMouseDown(e) {
        const pos = this.getMousePosition(e);
        this.mouseX = pos.x;
        this.mouseY = pos.y;
        
        // 発射エリア内でのクリックかチェック
        if (this.isInLaunchArea(pos.x, pos.y)) {
            // 状態を保存（新しいショット前）
            this.saveState();
            // 発射エリア内クリック - 新しいおはじきを発射点に準備
            this.exitEditMode();
            this.prepareNewShot();
            return;
        }
        
        // 既存のおはじきクリック処理（編集モード用）
        let clickedOhajiki = null;
        for (let ohajiki of this.ohajikis) {
            if (ohajiki.isPointInside(pos.x, pos.y)) {
                clickedOhajiki = ohajiki;
                break;
            }
        }
        
        if (clickedOhajiki) {
            if (this.editModeOhajiki && this.editModeOhajiki !== clickedOhajiki) {
                this.exitEditMode();
            }
            
            // 発射エリア内のおはじきのみドラッグ可能
            if (!clickedOhajiki.isEditMode && this.isInLaunchArea(clickedOhajiki.x, clickedOhajiki.y)) {
                this.selectedOhajiki = clickedOhajiki;
                clickedOhajiki.isSelected = true;
                clickedOhajiki.startDrag(pos.x, pos.y);
            }
        } else {
            this.exitEditMode();
            this.selectedOhajiki = null;
        }
    }
    
    enterEditMode(ohajiki) {
        this.exitEditMode();
        this.editModeOhajiki = ohajiki;
        ohajiki.enterEditMode();
        this.render();
    }
    
    exitEditMode() {
        if (this.editModeOhajiki) {
            // 編集モード終了時に状態を保存
            this.saveState();
            this.editModeOhajiki.exitEditMode();
            this.editModeOhajiki = null;
            this.render();
        }
    }
    
    handleMouseMove(e) {
        const pos = this.getMousePosition(e);
        this.mouseX = pos.x;
        this.mouseY = pos.y;
        
        // 発射エリア内でドラッグしていない時は発射位置を縦方向に調整
        if (!this.selectedOhajiki && this.isInLaunchArea(pos.x, pos.y)) {
            const minY = this.launchArea.y + 20;
            const maxY = this.launchArea.y + this.launchArea.height - 20;
            this.currentLaunchY = Math.max(minY, Math.min(maxY, pos.y));
            this.render();
        }
        
        if (this.editModeOhajiki && this.editModeOhajiki.isResizing) {
            this.editModeOhajiki.updateResize(pos.x, pos.y);
            this.render();
        } else if (this.selectedOhajiki && this.selectedOhajiki.isDragging) {
            this.render();
        }
    }
    
    handleMouseUp(e) {
        if (this.selectedOhajiki) {
            const pos = this.getMousePosition(e);
            
            // 編集モード中のおはじきは弾かない
            if (!this.selectedOhajiki.isEditMode) {
                this.selectedOhajiki.endDrag(pos.x, pos.y, this.physics.MAX_FORCE, this.physics.FORCE_MULTIPLIER);
                this.startAnimation();
                // ショット後にチームを切り替え
                this.switchTeam();
            } else {
                this.selectedOhajiki.endDrag(pos.x, pos.y, this.physics.MAX_FORCE, this.physics.FORCE_MULTIPLIER);
            }
            
            this.selectedOhajiki = null;
        }
    }
    
    handleMouseLeave(e) {
        this.handleMouseUp(e);
    }
    
    handleRightClick(e) {
        e.preventDefault();
    }
    
    handleRightMouseDown(e) {
        const pos = this.getMousePosition(e);
        this.mouseX = pos.x;
        this.mouseY = pos.y;
        
        // 編集モード中の材質ボタンクリック判定
        if (this.editModeOhajiki) {
            const materialButton = this.editModeOhajiki.getMaterialButtonAt(pos.x, pos.y);
            if (materialButton) {
                // 材質変更前に状態を保存
                this.saveState();
                this.editModeOhajiki.setMaterial(materialButton);
                this.render();
                return;
            }
        }
        
        let clickedOhajiki = null;
        for (let ohajiki of this.ohajikis) {
            if (ohajiki.isPointInside(pos.x, pos.y)) {
                clickedOhajiki = ohajiki;
                break;
            }
        }
        
        if (clickedOhajiki) {
            if (clickedOhajiki.isEditMode) {
                // 既に編集モードの場合はサイズ調整開始
                this.selectedOhajiki = clickedOhajiki;
                clickedOhajiki.startDrag(pos.x, pos.y);
            } else {
                // 編集モードに入る前に状態を保存
                this.saveState();
                this.enterEditMode(clickedOhajiki);
            }
        } else {
            this.exitEditMode();
        }
    }
    
    handleRightMouseUp(e) {
        if (this.selectedOhajiki && this.selectedOhajiki.isEditMode) {
            const pos = this.getMousePosition(e);
            this.selectedOhajiki.endDrag(pos.x, pos.y, this.physics.MAX_FORCE, this.physics.FORCE_MULTIPLIER);
            this.selectedOhajiki = null;
        }
    }
    
    handleKeyDown(e) {
        if (e.key === 'Escape') {
            this.exitEditMode();
        } else if (e.ctrlKey && e.key === 'z') {
            e.preventDefault();
            this.undo();
        }
    }
    
    
    handleResize() {
    }
    
    
    
    removeOhajiki(index) {
        if (index >= 0 && index < this.ohajikis.length) {
            this.ohajikis.splice(index, 1);
            this.render();
        }
    }
    
    reset() {
        this.ohajikis = [];
        this.selectedOhajiki = null;
        this.stopAnimation(true); // リセット時はゲーム終了チェックをスキップ
        
        // ゲーム状態をリセット
        this.gameState = {
            currentTeam: 'red',
            redShots: 0,
            blueShots: 0,
            maxShotsPerTeam: 3,
            redScore: 0,
            blueScore: 0,
            redTotalScore: 0,   // 総合スコアもリセット
            blueTotalScore: 0,  // 総合スコアもリセット
            roundNumber: 1,     // ラウンド数もリセット
            isGameActive: true,
            gameEnded: false
        };
        
        // 履歴もクリア
        this.gameHistory = [];
        
        this.selectedColor = this.gameState.currentTeam;
        this.render();
    }
    
    
    startAnimation() {
        if (!this.isAnimating) {
            this.isAnimating = true;
            this.lastTime = performance.now();
            this.gameLoop();
        }
    }
    
    stopAnimation(skipGameEndCheck = false) {
        this.isAnimating = false;
        // アニメーション終了後にゲーム終了チェック（リセット時は除く）
        if (!skipGameEndCheck) {
            this.checkGameEnd();
        }
        // UIマネージャーがあればUndoボタンの状態を更新
        if (this.uiManager) {
            this.uiManager.updateUndoButton();
        }
    }
    
    gameLoop(currentTime = performance.now()) {
        if (!this.isAnimating) return;
        
        const deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;
        
        this.update(deltaTime);
        this.render();
        
        if (this.physics.isSystemAtRest(this.ohajikis)) {
            this.stopAnimation();
        } else {
            requestAnimationFrame((time) => this.gameLoop(time));
        }
    }
    
    update(deltaTime) {
        for (let ohajiki of this.ohajikis) {
            if (!ohajiki.isDragging) {
                this.physics.updatePosition(ohajiki, deltaTime);
            }
        }
        
        this.physics.handleAllCollisions(this.ohajikis);
        
        this.ohajikis = this.physics.removeOutOfBounds(this.ohajikis, this.canvas.width, this.canvas.height);
    }
    
    render() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // カーリングターゲットを描画
        this.drawCurlingTarget();
        
        // 発射エリアを描画
        this.drawLaunchArea();
        
        // ゲーム情報を描画
        this.drawGameInfo();
        
        for (let ohajiki of this.ohajikis) {
            ohajiki.draw(this.ctx);
            if (ohajiki.isDragging) {
                ohajiki.drawDragLine(this.ctx, this.mouseX, this.mouseY);
            }
        }
    }
    
    drawCurlingTarget() {
        const ctx = this.ctx;
        const { centerX, centerY, innerRadius, middleRadius, outerRadius } = this.target;
        
        ctx.save();
        
        // 外側の円 (青色圏 - 1点)
        ctx.fillStyle = '#3498db';
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(centerX, centerY, outerRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // 中間の円 (白色圏 - 5点)
        ctx.fillStyle = '#ecf0f1';
        ctx.beginPath();
        ctx.arc(centerX, centerY, middleRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // 内側の円 (赤色圏 - 10点)
        ctx.fillStyle = '#e74c3c';
        ctx.beginPath();
        ctx.arc(centerX, centerY, innerRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // 中心点
        ctx.fillStyle = '#2c3e50';
        ctx.beginPath();
        ctx.arc(centerX, centerY, 5, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }
    
    drawLaunchArea() {
        const ctx = this.ctx;
        const { x, y, width, height, launchPointX } = this.launchArea;
        
        ctx.save();
        
        // 発射エリア背景
        ctx.fillStyle = 'rgba(52, 152, 219, 0.1)';
        ctx.strokeStyle = '#3498db';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 5]);
        ctx.fillRect(x, y, width, height);
        ctx.strokeRect(x, y, width, height);
        ctx.setLineDash([]);
        
        // 発射点（動的位置、灰色の点線円）
        ctx.strokeStyle = '#95a5a6';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(launchPointX, this.currentLaunchY, 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        
        // ラベル
        ctx.fillStyle = '#2c3e50';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('発射エリア', x + width/2, y - 10);
        
        ctx.restore();
    }
    
    drawGameInfo() {
        const ctx = this.ctx;
        const { currentTeam, redShots, blueShots, maxShotsPerTeam, redScore, blueScore, redTotalScore, blueTotalScore, roundNumber, gameEnded } = this.gameState;
        
        ctx.save();
        
        // 背景パネル
        const panelX = 190;
        const panelY = 10;
        const panelWidth = 450;
        const panelHeight = 105; // 最短距離表示のため15px拡大
        
        // グラデーション背景
        const gradient = ctx.createLinearGradient(panelX, panelY, panelX, panelY + panelHeight);
        gradient.addColorStop(0, 'rgba(52, 73, 94, 0.95)');
        gradient.addColorStop(1, 'rgba(44, 62, 80, 0.95)');
        ctx.fillStyle = gradient;
        ctx.fillRect(panelX, panelY, panelWidth, panelHeight);
        
        // パネル枠線
        ctx.strokeStyle = '#34495e';
        ctx.lineWidth = 2;
        ctx.strokeRect(panelX, panelY, panelWidth, panelHeight);
        
        // 現在のターンまたはゲーム終了表示
        ctx.textAlign = 'left';
        if (gameEnded) {
            ctx.fillStyle = '#e74c3c';
            ctx.font = 'bold 20px Arial';
            ctx.fillText('🏁 ゲーム終了', panelX + 15, panelY + 28);
        } else {
            const teamColor = currentTeam === 'red' ? '#e74c3c' : '#3498db';
            const teamEmoji = currentTeam === 'red' ? '🔴' : '🔵';
            ctx.fillStyle = teamColor;
            ctx.font = 'bold 18px Arial';
            ctx.fillText(`${teamEmoji} ${currentTeam === 'red' ? '赤' : '青'}チームのターン`, panelX + 15, panelY + 28);
        }
        
        // ショット数表示（プログレスバー風）
        const shotBarY = panelY + 40;
        const shotBarWidth = 180;
        const shotBarHeight = 8;
        
        // 赤チームのショット数バー
        ctx.fillStyle = 'rgba(231, 76, 60, 0.3)';
        ctx.fillRect(panelX + 15, shotBarY, shotBarWidth, shotBarHeight);
        ctx.fillStyle = '#e74c3c';
        ctx.fillRect(panelX + 15, shotBarY, (redShots / maxShotsPerTeam) * shotBarWidth, shotBarHeight);
        
        // 青チームのショット数バー
        ctx.fillStyle = 'rgba(52, 152, 219, 0.3)';
        ctx.fillRect(panelX + 15, shotBarY + 12, shotBarWidth, shotBarHeight);
        ctx.fillStyle = '#3498db';
        ctx.fillRect(panelX + 15, shotBarY + 12, (blueShots / maxShotsPerTeam) * shotBarWidth, shotBarHeight);
        
        // ショット数テキスト
        ctx.fillStyle = '#ecf0f1';
        ctx.font = '12px Arial';
        ctx.fillText(`🔴 ${redShots}/${maxShotsPerTeam}`, panelX + shotBarWidth + 25, shotBarY + 6);
        ctx.fillText(`🔵 ${blueShots}/${maxShotsPerTeam}`, panelX + shotBarWidth + 25, shotBarY + 18);
        
        // スコア表示（総合スコアを大きく、ラウンドスコアを小さく）
        const scoreX = panelX + 280;
        ctx.textAlign = 'center';
        
        // 総合スコア表示
        ctx.font = 'bold 24px Arial';
        ctx.fillStyle = '#e74c3c';
        ctx.fillText(redTotalScore.toString(), scoreX, panelY + 35);
        
        ctx.fillStyle = '#ecf0f1';
        ctx.font = 'bold 16px Arial';
        ctx.fillText('VS', scoreX + 30, panelY + 32);
        
        ctx.fillStyle = '#3498db';
        ctx.font = 'bold 24px Arial';
        ctx.fillText(blueTotalScore.toString(), scoreX + 60, panelY + 35);
        
        // ラウンド情報とラウンドスコア
        ctx.fillStyle = '#95a5a6';
        ctx.font = '12px Arial';
        ctx.fillText(`ラウンド ${roundNumber}`, scoreX + 30, panelY + 52);
        if (gameEnded) {
            ctx.fillText(`(${redScore}-${blueScore})`, scoreX + 30, panelY + 65);
        }
        
        // 現在の状況表示
        if (!gameEnded) {
            const currentLeader = this.calculateCurrentRoundLeader();
            if (currentLeader.message) {
                ctx.font = 'bold 14px Arial';
                ctx.fillStyle = '#f39c12';
                ctx.textAlign = 'center';
                ctx.fillText(currentLeader.message, panelX + panelWidth/2, panelY + 75);
            }
        } else {
            // ラウンド勝者表示
            const roundWinner = redScore > blueScore ? '🔴 赤チーム' : 
                              blueScore > redScore ? '🔵 青チーム' : '🤝 引き分け';
            ctx.font = 'bold 16px Arial';
            ctx.fillStyle = '#f1c40f';
            ctx.textAlign = 'center';
            ctx.fillText(`${roundWinner} がラウンド勝利!`, panelX + panelWidth/2, panelY + 75);
        }
        
        // 最短距離表示
        const closestDistance = this.getClosestOhajikiDistance();
        if (closestDistance !== null) {
            ctx.font = '12px Arial';
            ctx.fillStyle = '#95a5a6';
            ctx.textAlign = 'center';
            const distanceText = `🎯 中心最短距離: ${Math.round(closestDistance)}px`;
            ctx.fillText(distanceText, panelX + panelWidth/2, panelY + 90);
        }
        
        ctx.restore();
    }
    
    calculateCurrentRoundLeader() {
        if (this.ohajikis.length === 0) {
            return { message: '' };
        }
        
        // 現在の得点を計算（calculateRoundScoreと同じロジック）
        const { redPoints, bluePoints } = this.calculateRoundScore();
        
        if (redPoints > 0) {
            return { message: `赤チーム ${redPoints}点リード` };
        } else if (bluePoints > 0) {
            return { message: `青チーム ${bluePoints}点リード` };
        } else {
            return { message: '現在0-0' };
        }
    }
    
    async loadFromJSON(jsonFile) {
        try {
            const response = await fetch(jsonFile);
            const data = await response.json();
            
            // 既存のおはじきをクリア
            this.ohajikis = [];
            
            // JSONからおはじきを生成
            for (const ohajikiData of data.initialOhajikis) {
                const ohajiki = new Ohajiki(ohajikiData.x, ohajikiData.y, ohajikiData.color);
                ohajiki.setRadius(ohajikiData.radius || 15);
                ohajiki.setMaterial(ohajikiData.material || 'light');
                ohajiki.restitution = this.physics.RESTITUTION;
                this.ohajikis.push(ohajiki);
            }
            
            // ゲーム設定を適用と投擲数をリセット
            if (data.gameSettings) {
                if (data.gameSettings.maxShotsPerTeam) {
                    this.gameState.maxShotsPerTeam = data.gameSettings.maxShotsPerTeam;
                }
                if (data.gameSettings.startingTeam) {
                    this.gameState.currentTeam = data.gameSettings.startingTeam;
                    this.selectedColor = data.gameSettings.startingTeam;
                }
            }
            
            // 投擲数とゲーム状態をリセット
            this.gameState.redShots = 0;
            this.gameState.blueShots = 0;
            this.gameState.redScore = 0;
            this.gameState.blueScore = 0;
            this.gameState.isGameActive = true;
            this.gameState.gameEnded = false;
            
            this.render();
            return { success: true, data: data };
        } catch (error) {
            console.error('JSONファイルの読み込みに失敗しました:', error);
            return { success: false, error: error.message };
        }
    }
    
    isInLaunchArea(x, y) {
        const { x: areaX, y: areaY, width, height } = this.launchArea;
        return x >= areaX && x <= areaX + width && y >= areaY && y <= areaY + height;
    }
    
    prepareNewShot() {
        if (!this.gameState.isGameActive) return;
        
        // 現在のチームが最大ショット数に達しているかチェック
        if (this.getCurrentTeamShotCount() >= this.gameState.maxShotsPerTeam) {
            return;
        }
        
        // 発射点に新しいおはじきを準備（動的位置を使用）
        const { launchPointX } = this.launchArea;
        const teamColor = this.gameState.currentTeam;
        const newOhajiki = new Ohajiki(launchPointX, this.currentLaunchY, teamColor);
        newOhajiki.restitution = this.physics.RESTITUTION;
        
        // UIManagerから選択された重さを取得して設定
        if (this.uiManager) {
            const selectedWeight = this.uiManager.getSelectedWeight();
            newOhajiki.setMaterial(selectedWeight);
            console.log(`新しいおはじき作成: 色=${teamColor}, 重さ=${selectedWeight}, 質量=${newOhajiki.mass.toFixed(3)}`);
        } else {
            console.warn('UIManager参照が見つかりません - デフォルト重さを使用');
        }
        
        // 既存のおはじきと重複しないかチェック
        let collision = false;
        for (let existing of this.ohajikis) {
            if (newOhajiki.checkCollision(existing)) {
                collision = true;
                break;
            }
        }
        
        if (!collision) {
            this.selectedOhajiki = newOhajiki;
            newOhajiki.isSelected = true;
            newOhajiki.startDrag(launchPointX, this.currentLaunchY);
            this.ohajikis.push(newOhajiki);
            this.render();
        }
    }
    
    getCurrentTeamShotCount() {
        return this.gameState.currentTeam === 'red' ? this.gameState.redShots : this.gameState.blueShots;
    }
    
    switchTeam() {
        if (this.gameState.currentTeam === 'red') {
            this.gameState.redShots++;
            this.gameState.currentTeam = 'blue';
        } else {
            this.gameState.blueShots++;
            this.gameState.currentTeam = 'red';
        }
        
        this.selectedColor = this.gameState.currentTeam;
    }
    
    checkGameEnd() {
        // 両チームが最大ショット数に達した場合のみゲーム終了
        if (this.gameState.redShots >= this.gameState.maxShotsPerTeam && 
            this.gameState.blueShots >= this.gameState.maxShotsPerTeam) {
            this.endGame();
            return true;
        }
        return false;
    }
    
    endGame() {
        // ラウンド終了時の得点計算
        const { redPoints, bluePoints } = this.calculateRoundScore();
        this.gameState.redScore = redPoints;
        this.gameState.blueScore = bluePoints;
        
        // 総合スコアに加算
        this.gameState.redTotalScore += redPoints;
        this.gameState.blueTotalScore += bluePoints;
        
        this.gameState.isGameActive = false;
        this.gameState.gameEnded = true;
        
        this.render();
        
        // 3秒後に新しいラウンドを開始
        setTimeout(() => {
            this.startNewRound();
        }, 3000);
    }
    
    startNewRound() {
        // おはじきをクリアして新しいラウンドを開始
        this.ohajikis = [];
        this.gameState.currentTeam = 'red';
        this.gameState.redShots = 0;
        this.gameState.blueShots = 0;
        this.gameState.redScore = 0;    // ラウンドスコアをリセット
        this.gameState.blueScore = 0;   // ラウンドスコアをリセット
        this.gameState.roundNumber++;   // ラウンド数を増やす
        this.gameState.isGameActive = true;
        this.gameState.gameEnded = false;
        
        this.selectedColor = this.gameState.currentTeam;
        this.selectedOhajiki = null;
        this.render();
    }
    
    calculateRoundScore() {
        const { centerX, centerY } = this.target;
        const distances = [];
        
        // すべてのおはじきの中心からの距離を計算
        for (let ohajiki of this.ohajikis) {
            const dx = ohajiki.x - centerX;
            const dy = ohajiki.y - centerY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            distances.push({ ohajiki, distance, color: ohajiki.color });
        }
        
        // 距離順にソート
        distances.sort((a, b) => a.distance - b.distance);
        
        if (distances.length === 0) {
            return { redPoints: 0, bluePoints: 0 };
        }
        
        // 最短距離のチーム色を取得
        const closestColor = distances[0].color;
        let points = 0;
        
        // カーリングルール: 相手チームより近いおはじきの数が得点
        for (let item of distances) {
            if (item.color === closestColor) {
                points++;
            } else {
                // 相手チームのおはじきが出現したら終了
                break;
            }
        }
        
        return closestColor === 'red' 
            ? { redPoints: points, bluePoints: 0 }
            : { redPoints: 0, bluePoints: points };
    }
    
    
    getOhajikiCount() {
        return {
            total: this.ohajikis.length,
            red: this.ohajikis.filter(o => o.color === 'red').length,
            blue: this.ohajikis.filter(o => o.color === 'blue').length
        };
    }
    
    getClosestOhajikiDistance() {
        if (this.ohajikis.length === 0) return null;
        
        const centerX = 600;
        const centerY = 300;
        
        let minDistance = Infinity;
        for (const ohajiki of this.ohajikis) {
            const dx = ohajiki.x - centerX;
            const dy = ohajiki.y - centerY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance < minDistance) {
                minDistance = distance;
            }
        }
        
        return minDistance;
    }
    
    isMoving() {
        return !this.physics.isSystemAtRest(this.ohajikis);
    }
    
    // 履歴管理メソッド
    saveState() {
        const state = {
            ohajikis: this.ohajikis.map(ohajiki => ({
                x: ohajiki.x,
                y: ohajiki.y,
                vx: ohajiki.vx,
                vy: ohajiki.vy,
                radius: ohajiki.radius,
                color: ohajiki.color,
                material: ohajiki.material
            })),
            gameState: { ...this.gameState },
            selectedColor: this.selectedColor,
            currentLaunchY: this.currentLaunchY
        };
        
        this.gameHistory.push(state);
        
        if (this.gameHistory.length > this.maxHistorySize) {
            this.gameHistory.shift();
        }
    }
    
    restoreState(state) {
        this.ohajikis = state.ohajikis.map(data => {
            const ohajiki = new Ohajiki(data.x, data.y, data.color);
            ohajiki.vx = data.vx;
            ohajiki.vy = data.vy;
            ohajiki.setRadius(data.radius);
            ohajiki.setMaterial(data.material);
            ohajiki.restitution = this.physics.RESTITUTION;
            return ohajiki;
        });
        
        this.gameState = { ...state.gameState };
        this.selectedColor = state.selectedColor;
        this.currentLaunchY = state.currentLaunchY;
        
        this.selectedOhajiki = null;
        this.editModeOhajiki = null;
        this.stopAnimation(true);
        this.render();
    }
    
    undo() {
        if (this.gameHistory.length === 0) {
            return false;
        }
        
        if (this.isAnimating) {
            return false;
        }
        
        const previousState = this.gameHistory.pop();
        this.restoreState(previousState);
        return true;
    }
    
    canUndo() {
        return this.gameHistory.length > 0 && !this.isAnimating;
    }
}