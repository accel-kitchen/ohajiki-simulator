let gameManager;
let uiManager;

document.addEventListener('DOMContentLoaded', () => {
    initializeGame();
});

function initializeGame() {
    try {
        gameManager = new GameManager('game-canvas');
        uiManager = new UIManager(gameManager);
        
        // GameManagerにUIManagerの参照を設定
        gameManager.setUIManager(uiManager);
        
        gameManager.render();
        
        console.log('おはじきシミュレーターが正常に初期化されました');
        console.log('デバッグモード: F12を押してコンソールで enableDebug() または disableDebug() を実行');
        
    } catch (error) {
        console.error('ゲームの初期化に失敗しました:', error);
        showErrorMessage('ゲームの初期化に失敗しました。ページを再読み込みしてください。');
    }
}

function enableDebug() {
    if (uiManager) {
        uiManager.enableDebugMode();
        console.log('デバッグモードが有効になりました');
    }
}

function disableDebug() {
    if (uiManager) {
        uiManager.disableDebugMode();
        console.log('デバッグモードが無効になりました');
    }
}

function showErrorMessage(message) {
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

function getGameInfo() {
    if (gameManager) {
        const count = gameManager.getOhajikiCount();
        const energy = gameManager.physics.getTotalKineticEnergy(gameManager.ohajikis);
        
        console.log('=== ゲーム情報 ===');
        console.log(`おはじき総数: ${count.total}`);
        console.log(`赤: ${count.red}, 青: ${count.blue}`);
        console.log(`運動エネルギー: ${energy.toFixed(3)}`);
        console.log(`動作状態: ${gameManager.isMoving() ? '動作中' : '静止'}`);
        console.log(`アニメーション: ${gameManager.isAnimating ? 'ON' : 'OFF'}`);
        console.log(`編集モード: ${gameManager.editModeOhajiki ? 'ON' : 'OFF'}`);
        
        console.log('\n=== 材質分析 ===');
        const materials = { plastic: 0, aluminum: 0, copper: 0 };
        const totalMass = gameManager.ohajikis.reduce((sum, o) => {
            materials[o.material]++;
            return sum + o.mass;
        }, 0);
        
        console.log(`プラスチック: ${materials.plastic}, アルミ: ${materials.aluminum}, 銅: ${materials.copper}`);
        console.log(`総質量: ${totalMass.toFixed(3)}`);
        
        return {
            count,
            energy,
            isMoving: gameManager.isMoving(),
            isAnimating: gameManager.isAnimating,
            materials,
            totalMass
        };
    }
    return null;
}

function addRandomOhajiki(count = 1, color = null) {
    if (gameManager) {
        for (let i = 0; i < count; i++) {
            gameManager.addOhajiki(null, null, color);
        }
        uiManager.updateUI();
        console.log(`${count}個のおはじきを追加しました`);
    }
}

function clearAllOhajikis() {
    if (gameManager && confirm('本当に全てのおはじきを削除しますか？')) {
        gameManager.ohajikis = [];
        gameManager.render();
        uiManager.updateUI();
        console.log('全てのおはじきを削除しました');
    }
}

window.gameManager = gameManager;
window.uiManager = uiManager;
window.enableDebug = enableDebug;
window.disableDebug = disableDebug;
window.getGameInfo = getGameInfo;
window.addRandomOhajiki = addRandomOhajiki;
window.clearAllOhajikis = clearAllOhajikis;