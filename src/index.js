import './styles.css';
import { initGame, startGame, playAgain, showLogin } from './game.js';

// Make functions globally available for HTML onclick attributes
window.startGame = startGame;
window.playAgain = playAgain;
window.showLogin = showLogin;

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', async () => {
  const loader = document.getElementById('loader');
  const welcomeScreen = document.getElementById('welcome-screen');
  
  try {
    console.log('Starting game initialization...');
    
    // Initialize the game (but don't show login screen yet - wait for welcome screen tap)
    await initGame();
    console.log('Game initialization complete');
    
    // Hide loader but keep welcome screen active
    if (loader) {
      loader.style.display = 'none';
    }
    
  } catch (error) {
    console.error('Error initializing game:', error);
    if (loader) {
      loader.innerHTML = '<p>Error loading quiz. Please try again.</p>';
    }
  }
});