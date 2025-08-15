let linearGameManager;
let linearUIManager;

document.addEventListener('DOMContentLoaded', () => {
    initializeLinearGame();
});

function initializeLinearGame() {
    try {
        linearGameManager = new LinearGameManager('game-canvas');
        linearUIManager = new LinearUIManager(linearGameManager);
        
        // GameManagerにUIManagerの参照を設定
        linearGameManager.setUIManager(linearUIManager);
        
        linearGameManager.render();
        
        console.log('1次元おはじきシミュレーターが正常に初期化されました');
        console.log('デバッグモード: F12を押してコンソールで enableLinearDebug() または disableLinearDebug() を実行');
        
    } catch (error) {
        console.error('1次元ゲームの初期化に失敗しました:', error);
        showLinearErrorMessage('1次元ゲームの初期化に失敗しました。ページを再読み込みしてください。');
    }
}

function enableLinearDebug() {
    if (linearUIManager) {
        linearUIManager.enableDebugMode();
        console.log('1次元ゲーム デバッグモードが有効になりました');
    }
}

function disableLinearDebug() {
    if (linearUIManager) {
        linearUIManager.disableDebugMode();
        console.log('1次元ゲーム デバッグモードが無効になりました');
    }
}

function showLinearErrorMessage(message) {
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background-color: #e74c3c;
        color: white;
        padding: 20px;
        border-radius: 10px;
        text-align: center;
        z-index: 10000;
        font-size: 16px;
        font-weight: bold;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
    `;
    errorDiv.textContent = message;
    document.body.appendChild(errorDiv);
    
    setTimeout(() => {
        if (errorDiv.parentNode) {
            errorDiv.parentNode.removeChild(errorDiv);
        }
    }, 5000);
}

function getLinearGameInfo() {
    if (linearGameManager) {
        const count = linearGameManager.getOhajikiCount();
        const energy = linearGameManager.physics.getTotalKineticEnergy(linearGameManager.ohajikis);
        
        console.log('=== 1次元ゲーム情報 ===');
        console.log(`おはじき総数: ${count.total}`);
        console.log(`赤: ${count.red}, 青: ${count.blue}`);
        console.log(`X方向運動エネルギー: ${energy.toFixed(3)}`);
        console.log(`動作状態: ${linearGameManager.isMoving() ? '動作中' : '静止'}`);
        console.log(`アニメーション: ${linearGameManager.isAnimating ? 'ON' : 'OFF'}`);
        console.log(`編集モード: ${linearGameManager.editModeOhajiki ? 'ON' : 'OFF'}`);
        
        console.log('\n=== 位置分析 ===');
        linearGameManager.ohajikis.forEach((o, i) => {
            console.log(`おはじき${i+1}: X=${o.x.toFixed(1)}, 重さ=${o.material}, 速度=${o.vx.toFixed(2)}`);
        });
        
        return {
            count,
            energy,
            isMoving: linearGameManager.isMoving(),
            isAnimating: linearGameManager.isAnimating,
            ohajikis: linearGameManager.ohajikis.map(o => ({
                x: o.x,
                material: o.material,
                vx: o.vx
            }))
        };
    }
    return null;
}

function addLinearRandomOhajiki(count = 1, color = null) {
    if (linearGameManager) {
        for (let i = 0; i < count; i++) {
            const randomY = 200 + Math.random() * 100;
            const randomColor = color || (Math.random() > 0.5 ? 'red' : 'blue');
            const ohajiki = new LinearOhajiki(300 + Math.random() * 200, randomY, randomColor);
            ohajiki.restitution = linearGameManager.physics.RESTITUTION;
            linearGameManager.ohajikis.push(ohajiki);
        }
        linearGameManager.render();
        console.log(`${count}個の1次元おはじきを追加しました`);
    }
}

function clearLinearAllOhajikis() {
    if (linearGameManager && confirm('本当に全ての1次元おはじきを削除しますか？')) {
        linearGameManager.ohajikis = [];
        linearGameManager.render();
        console.log('全ての1次元おはじきを削除しました');
    }
}

// グローバル関数として公開
window.linearGameManager = linearGameManager;
window.linearUIManager = linearUIManager;
window.enableLinearDebug = enableLinearDebug;
window.disableLinearDebug = disableLinearDebug;
window.getLinearGameInfo = getLinearGameInfo;
window.addLinearRandomOhajiki = addLinearRandomOhajiki;
window.clearLinearAllOhajikis = clearLinearAllOhajikis;