import { createClient } from '@supabase/supabase-js';

// Get Supabase credentials from environment variables
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;

const client = createClient(SUPABASE_URL, SUPABASE_KEY);

/* ----------  FIXED TIMER  ---------- */
let timer = null;
let timeLeft = 10;

// 🎮 GAME STATE
let currentPlayer = '';
let questions = [];
let currentQuestionIndex = 0;
let score = 0;
let correctAnswersCount = 0;
let countdownTimer = null;
let userAnswers = [];

// 🔀 SHUFFLE QUESTIONS FUNCTION
function shuffleQuestions() {
    for (let i = questions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [questions[i], questions[j]] = [questions[j], questions[i]];
    }
    console.log('Questions shuffled!');
}

// 🎉 CONFETTI FUNCTION
function startConfetti() {
    if (typeof confetti === 'undefined') return;
    
    const duration = 3000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 1000 };

    const interval = setInterval(function() {
        const timeLeft = animationEnd - Date.now();
        if (timeLeft <= 0) return clearInterval(interval);

        const particleCount = 50 * (timeLeft / duration);
        confetti({ ...defaults, particleCount, origin: { x: Math.random() * 0.8 + 0.1, y: Math.random() - 0.2 } });
    }, 250);
}

// 📊 UPDATE PROGRESS BAR - NEW FUNCTION
function updateProgressBar() {
    const totalQuestions = questions.length;
    const progressPercentage = Math.round(((currentQuestionIndex) / totalQuestions) * 100);
    const currentPercentage = Math.round((correctAnswersCount / currentQuestionIndex) * 100) || 0;
    
    // Update progress bar
    const progressBar = document.getElementById('progress-bar');
    if (progressBar) {
        progressBar.style.width = `${progressPercentage}%`;
    }
    
    // Update progress text
    const progressText = document.getElementById('progress-text');
    if (progressText) {
        progressText.textContent = `${currentQuestionIndex}/${totalQuestions}`;
    }
    
    // Update percentage display
    const percentageDisplay = document.getElementById('percentage-display');
    if (percentageDisplay) {
        percentageDisplay.textContent = `${currentPercentage}%`;
        // Color coding based on percentage
        if (currentPercentage >= 70) {
            percentageDisplay.style.color = '#27ae60';
        } else if (currentPercentage >= 50) {
            percentageDisplay.style.color = '#f39c12';
        } else {
            percentageDisplay.style.color = '#e74c3c';
        }
    }
}

// 🚀 INIT GAME
async function initGame() {
    await loadQuestions();
    await loadLeaderboard();
}

// 📥 LOAD QUESTIONS
async function loadQuestions() {
    const { data, error } = await client.from('questions').select('*');
    if (error) {
        console.error('Error loading questions:', error);
        return;
    }
    questions = data;
    shuffleQuestions();
    userAnswers = [];
}

// 🏆 LOAD LEADERBOARD
async function loadLeaderboard() {
    const { data, error } = await client.from('scores').select('*').order('score', { ascending: false }).limit(5);
    const scoresElement = document.getElementById('top-scores');
    
    if (error) {
        scoresElement.innerHTML = '<p>Error loading scores</p>';
        return;
    }

    if (data.length === 0) {
        scoresElement.innerHTML = '<p>No scores yet! Be the first!</p>';
        return;
    }

    scoresElement.innerHTML = data.map((score, index) => `
        <div class="leaderboard-item">
            <span>${index + 1}. ${score.player_name}</span>
            <span>${score.score} pts</span>
        </div>
    `).join('');
}

// 🎯 START GAME
function startGame() {
    console.log('Start game called');
    const username = document.getElementById('username').value.trim();
    if (!username) {
        alert('Please enter your name!');
        return;
    }
    if (questions.length === 0) {
        alert('No questions found!');
        return;
    }

    currentPlayer = username;
    console.log('Player name set to:', currentPlayer);
    showScreen('countdown-screen');
    
    // Make sure player name is displayed
    const playerNameElement = document.getElementById('player-name');
    if (playerNameElement) {
        playerNameElement.textContent = currentPlayer;
    }
    
    score = 0;
    correctAnswersCount = 0;
    currentQuestionIndex = 0;
    userAnswers = [];
    startCountdown();
}

// 🕒 COUNTDOWN FUNCTION
function startCountdown() {
    console.log('Countdown starting...');
    let countdown = 3;
    const countdownElement = document.getElementById('countdown-number');
    
    if (!countdownElement) {
        console.error('Countdown element not found!');
        return;
    }
    
    countdownElement.textContent = countdown;
    
    countdownTimer = setInterval(() => {
        countdown--;
        console.log('Countdown:', countdown);
        
        if (countdown > 0) {
            countdownElement.textContent = countdown;
        } else {
            countdownElement.textContent = "GO!";
            console.log('Countdown finished, switching to game...');
            
            setTimeout(() => {
                clearInterval(countdownTimer);
                console.log('About to show game screen...');
                showScreen('game-screen');
                console.log('About to load first question...');
                loadQuestion();
            }, 1000);
        }
    }, 1000);
}

// ❓ LOAD QUESTION - UPDATED for compact layout
function loadQuestion() {
    console.log('Loading question, index:', currentQuestionIndex);
    
    if (currentQuestionIndex >= questions.length) {
        console.log('No more questions, ending game');
        endGame();
        return;
    }

    const question = questions[currentQuestionIndex];
    console.log('Current question:', question);
    
    // Update score display
    const scoreElement = document.getElementById('score');
    if (scoreElement) {
        scoreElement.textContent = score;
    }
    
    // Update progress bar
    updateProgressBar();
    
    const picBox = document.getElementById('question-image');
    const txtBox = document.getElementById('question-text');
    const questionBox = document.querySelector('.question-box');
    
    if (picBox && txtBox && questionBox) {
        // Check if the question has an image
        const hasImage = question.image_url && question.image_url.trim() !== '';
        
        if (hasImage) {
            // Show image and set its source - make image smaller
            picBox.style.display = 'block';
            picBox.src = question.image_url;
            picBox.alt = question.question_text || 'Question image';
            picBox.style.maxHeight = '200px'; // Smaller image
            picBox.style.width = 'auto';
            picBox.style.maxWidth = '100%';
        } else {
            // Hide image container completely
            picBox.style.display = 'none';
        }
        
        // Always show and set the question text
        txtBox.style.display = 'block';
        txtBox.textContent = question.question_text;
        
        // Compact layout
        questionBox.style.flexDirection = 'column';
        questionBox.style.gap = '15px'; // Reduced gap
        questionBox.style.minHeight = '300px'; // Reduced height
        questionBox.style.justifyContent = 'flex-start'; // Start from top
        questionBox.style.alignItems = 'center';
        questionBox.style.margin = '10px 0'; // Reduced margin
        
        // Adjust text positioning based on image presence
        if (hasImage) {
            txtBox.style.marginTop = '5px';
            txtBox.style.marginBottom = '5px';
            txtBox.style.fontSize = '1.2rem'; // Smaller text
            txtBox.style.padding = '0 15px';
        } else {
            // When no image, use less vertical space
            txtBox.style.marginTop = '40px'; // Reduced margin
            txtBox.style.marginBottom = '40px';
            txtBox.style.fontSize = '1.3rem'; // Slightly larger but still compact
            txtBox.style.textAlign = 'center';
            txtBox.style.padding = '0 15px';
        }
    }

    const answersDiv = document.getElementById('answers');
    if (answersDiv) {
        answersDiv.innerHTML = '';

        const answers = [question.correct_answer, question.option_b, question.option_c, question.option_d]
            .sort(() => Math.random() - 0.5);

        answers.forEach(answer => {
            const button = document.createElement('button');
            button.textContent = answer;
            button.onclick = () => checkAnswer(answer, question.correct_answer, question);
            // Make answer buttons more compact
            button.style.padding = '10px 8px';
            button.style.fontSize = '0.9em';
            button.style.margin = '3px';
            answersDiv.appendChild(button);
        });

        // Make answers grid more compact
        answersDiv.style.gap = '8px';
        answersDiv.style.margin = '10px 0';

        startTimer();
    } else {
        console.error('Answers div not found!');
    }
}

// ⏱️ TIMER
function startTimer() {
    clearInterval(timer);
    timeLeft = 10;
    
    const timerElement = document.getElementById('timer');
    if (timerElement) {
        timerElement.textContent = timeLeft;
    }

    timer = setInterval(() => {
        timeLeft--;
        
        const timerElement = document.getElementById('timer');
        if (timerElement) {
            timerElement.textContent = timeLeft;
        }
        
        if (timeLeft <= 0) {
            clearInterval(timer);
            // Record unanswered question as wrong
            const currentQuestion = questions[currentQuestionIndex];
            userAnswers.push({
                question: currentQuestion,
                userAnswer: null,
                correctAnswer: currentQuestion.correct_answer,
                isCorrect: false
            });
            nextQuestion();
        }
    }, 1000);
}

// ✅ CHECK ANSWER - UPDATED to track user answers
function checkAnswer(selected, correct, question) {
    clearInterval(timer);
    const buttons = document.querySelectorAll('#answers button');
    
    // Record user answer
    userAnswers.push({
        question: question,
        userAnswer: selected,
        correctAnswer: correct,
        isCorrect: selected === correct
    });
    
    buttons.forEach(button => {
        button.disabled = true;
        if (button.textContent === correct) {
            button.classList.add('correct');
        } else if (button.textContent === selected) {
            button.classList.add('wrong');
        }
    });

    if (selected === correct) {
        const points = 10 + timeLeft;
        score += points;
        correctAnswersCount++;
        
        const scoreElement = document.getElementById('score');
        if (scoreElement) {
            scoreElement.textContent = score;
        }
    }

    setTimeout(nextQuestion, 2000);
}

// ➡️ NEXT QUESTION
function nextQuestion() {
    currentQuestionIndex++;
    loadQuestion();
}

// 🏁 END GAME - UPDATED to show review screen first
async function endGame() {
    await client.from('scores').insert([{ player_name: currentPlayer, score: score }]);
    
    // Show results review screen instead of final leaderboard immediately
    showResultsReview();
}

// 📊 SHOW RESULTS REVIEW - NEW FUNCTION
function showResultsReview() {
    const totalQuestions = questions.length;
    const percentage = Math.round((correctAnswersCount / totalQuestions) * 100);
    
    // Update the review screen with results
    const reviewScoreElement = document.getElementById('review-score');
    const reviewPercentageElement = document.getElementById('review-percentage');
    const reviewSummaryElement = document.getElementById('review-summary');
    const wrongAnswersListElement = document.getElementById('wrong-answers-list');
    
    if (reviewScoreElement) {
        reviewScoreElement.textContent = score;
    }
    
    if (reviewPercentageElement) {
        reviewPercentageElement.textContent = `${percentage}%`;
    }
    
    if (reviewSummaryElement) {
        reviewSummaryElement.textContent = `You got ${correctAnswersCount} out of ${totalQuestions} questions correct.`;
    }
    
    // Show wrong answers
    if (wrongAnswersListElement) {
        const wrongAnswers = userAnswers.filter(answer => !answer.isCorrect);
        
        if (wrongAnswers.length === 0) {
            wrongAnswersListElement.innerHTML = '<p style="color: #27ae60; font-weight: bold;">🎉 Perfect! You got all questions correct!</p>';
        } else {
            wrongAnswersListElement.innerHTML = wrongAnswers.map((answer, index) => `
                <div class="wrong-answer-item">
                    <div class="question-review">
                        <strong>Question ${userAnswers.indexOf(answer) + 1}:</strong> ${answer.question.question_text}
                    </div>
                    <div class="answer-review">
                        <span class="wrong-answer">Your answer: ${answer.userAnswer || 'No answer'}</span>
                        <span class="correct-answer">Correct answer: ${answer.correctAnswer}</span>
                    </div>
                </div>
            `).join('');
        }
    }
    
    // Show confetti for high scores
    if (percentage >= 70) {
        startConfetti();
    }
    
    showScreen('results-review-screen');
}

// ➡️ CONTINUE TO LEADERBOARD - FIXED FUNCTION
async function showFinalResults() {
    const totalQuestions = questions.length;
    const percentage = Math.round((correctAnswersCount / totalQuestions) * 100);
    
    const finalScoreElement = document.getElementById('final-score');
    if (finalScoreElement) {
        finalScoreElement.textContent = score;
    }
    
    let message = '';
    if (percentage >= 70) {
        message = `🎉 Congratulations! You got ${correctAnswersCount}/${totalQuestions} correct (${percentage}%)!`;
    } else if (percentage >= 50) {
        message = `👍 You are getting there! You got ${correctAnswersCount}/${totalQuestions} correct (${percentage}%).`;
    } else {
        message = `💪 Try harder next time! You got ${correctAnswersCount}/${totalQuestions} correct (${percentage}%).`;
    }
    
    const resultsTextElement = document.getElementById('results-text');
    if (resultsTextElement) {
        resultsTextElement.innerHTML = message;
    }
    
    // LOAD THE LEADERBOARD BEFORE SHOWING THE SCREEN - THIS WAS MISSING
    await loadFinalLeaderboard();
    showScreen('results-screen');
}

// 🏆 LOAD FINAL LEADERBOARD
async function loadFinalLeaderboard() {
    const { data, error } = await client.from('scores').select('*').order('score', { ascending: false }).limit(10);
    const leaderboardElement = document.getElementById('leaderboard-scores');
    
    if (error) {
        console.error('Error loading final leaderboard:', error);
        return;
    }
    
    if (leaderboardElement) {
        if (data.length === 0) {
            leaderboardElement.innerHTML = '<p>No scores yet! Be the first to top the leaderboard!</p>';
        } else {
            leaderboardElement.innerHTML = data.map((score, index) => `
                <div class="leaderboard-item">
                    <span>${index + 1}. ${score.player_name}</span>
                    <span>${score.score} pts</span>
                    <small>${new Date(score.create_at).toLocaleDateString()}</small>
                </div>
            `).join('');
        }
    }
}

// 🔄 RESTART GAME
function playAgain() {
    shuffleQuestions();
    showScreen('countdown-screen');
    score = 0;
    correctAnswersCount = 0;
    currentQuestionIndex = 0;
    userAnswers = [];
    startCountdown();
}

// 🏠 BACK TO LOGIN
function showLogin() {
    showScreen('login-screen');
    document.getElementById('username').value = '';
    loadLeaderboard();
}

// 🖥️ SCREEN MANAGEMENT
function showScreen(screenName) {
    console.log('Switching to screen:', screenName);
    
    // Hide all screens
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
        screen.style.display = 'none';
    });
    
    // Show the target screen
    const targetScreen = document.getElementById(screenName);
    if (targetScreen) {
        targetScreen.style.display = 'block';
        targetScreen.classList.add('active');
        console.log('Successfully switched to:', screenName);
    } else {
        console.error('Screen not found:', screenName);
    }
}

// Make functions globally available
window.startGame = startGame;
window.playAgain = playAgain;
window.showLogin = showLogin;
window.initGame = initGame;
window.showFinalResults = showFinalResults;

// Export functions for modules
export { initGame, startGame, playAgain, showLogin };