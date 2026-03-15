// Villa image gallery — stores per-villa image data and current index
var villaImages = {};
var villaCurrentIndex = {};
var carouselIntervals = {};
var CAROUSEL_DELAY = 4000; // 4 seconds between auto-slides

function initGallery(villaId, images) {
    villaImages[villaId] = images;
    villaCurrentIndex[villaId] = 0;

    // Start auto-carousel if more than 1 image
    if (images.length > 1) {
        startCarousel(villaId);
    }
}

function showImage(villaId, index) {
    villaCurrentIndex[villaId] = index;
    var mainImg = document.getElementById('main-' + villaId);
    if (mainImg) {
        // Add fade transition
        mainImg.classList.add('fade-out');
        setTimeout(function() {
            mainImg.src = '/uploads/' + villaImages[villaId][index];
            mainImg.classList.remove('fade-out');
            mainImg.classList.add('fade-in');
            setTimeout(function() {
                mainImg.classList.remove('fade-in');
            }, 300);
        }, 200);
    }
    // Update active thumbnail
    var thumbContainer = document.getElementById('thumbs-' + villaId);
    if (thumbContainer) {
        var thumbs = thumbContainer.getElementsByTagName('img');
        for (var i = 0; i < thumbs.length; i++) {
            thumbs[i].classList.remove('active');
        }
        if (thumbs[index]) {
            thumbs[index].classList.add('active');
        }
    }
    // Update carousel indicators
    var indicators = document.querySelectorAll('#indicators-' + villaId + ' .indicator');
    for (var j = 0; j < indicators.length; j++) {
        indicators[j].classList.remove('active');
    }
    if (indicators[index]) {
        indicators[index].classList.add('active');
    }
}

function nextImage(villaId) {
    var images = villaImages[villaId];
    if (!images) return;
    villaCurrentIndex[villaId] = (villaCurrentIndex[villaId] + 1) % images.length;
    showImage(villaId, villaCurrentIndex[villaId]);
}

function prevImage(villaId) {
    var images = villaImages[villaId];
    if (!images) return;
    villaCurrentIndex[villaId] = (villaCurrentIndex[villaId] - 1 + images.length) % images.length;
    showImage(villaId, villaCurrentIndex[villaId]);
}

// Auto-carousel functions
function startCarousel(villaId) {
    stopCarousel(villaId); // Clear any existing interval
    carouselIntervals[villaId] = setInterval(function() {
        nextImage(villaId);
    }, CAROUSEL_DELAY);
}

function stopCarousel(villaId) {
    if (carouselIntervals[villaId]) {
        clearInterval(carouselIntervals[villaId]);
        carouselIntervals[villaId] = null;
    }
}

// Pause carousel on hover, resume on leave
function pauseCarousel(villaId) {
    stopCarousel(villaId);
}

function resumeCarousel(villaId) {
    if (villaImages[villaId] && villaImages[villaId].length > 1) {
        startCarousel(villaId);
    }
}

// Reset carousel timer on manual navigation (prev/next/thumbnail click)
function manualNav(villaId, action) {
    stopCarousel(villaId);
    action();
    resumeCarousel(villaId);
}

// Modal functions
function openModal(villaId) {
    document.getElementById('villa_id').value = villaId;
    document.getElementById('reservationModal').style.display = 'block';
}

function closeModal() {
    document.getElementById('reservationModal').style.display = 'none';
}

function openReservationsModal() {
    document.getElementById('myReservationsModal').style.display = 'block';
}

function closeReservationsModal() {
    document.getElementById('myReservationsModal').style.display = 'none';
}

// Close modals on overlay click
window.onclick = function(event) {
    var reservationModal = document.getElementById('reservationModal');
    var myReservationsModal = document.getElementById('myReservationsModal');
    if (event.target === reservationModal) {
        closeModal();
    }
    if (event.target === myReservationsModal) {
        closeReservationsModal();
    }
};

// Password toggle
function togglePassword() {
    var passwordField = document.getElementById('password');
    var toggleText = document.getElementById('toggleText');
    if (passwordField.type === 'password') {
        passwordField.type = 'text';
        if (toggleText) toggleText.innerText = 'Hide Password';
    } else {
        passwordField.type = 'password';
        if (toggleText) toggleText.innerText = 'Show Password';
    }
}
