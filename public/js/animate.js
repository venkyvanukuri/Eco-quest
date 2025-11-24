const observerX = new IntersectionObserver((entries) => {
    entries.forEach((entry) =>{
        if(entry.isIntersecting){
            entry.target.classList.add("show-x");
        }
    });
})

let hiddenElementsX = document.querySelectorAll(".hidden-x");
hiddenElementsX.forEach((e) => {
    observerX.observe(e);
});
const observerY = new IntersectionObserver((entries) => {
    entries.forEach((entry) =>{
        if(entry.isIntersecting){
            entry.target.classList.add("show-y");
        }
    });
})

let hiddenElementsY = document.querySelectorAll(".hidden-y");
hiddenElementsY.forEach((e) => {
    observerY.observe(e);
});

/* Sign-up Alert JS */
 // Wait for the DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    // Get the success alert element
    const successAlert = document.getElementById('success-alert');

    // Set a timeout to hide the alert after 1.5 seconds
    setTimeout(function() {
        // Add fade-out effect (optional)
        successAlert.style.transition = 'opacity 0.5s ease';
        successAlert.style.opacity = '0';
        
        // Remove the element from DOM after fade completes
        setTimeout(function() {
            successAlert.remove();
        }, 2500);
    }, 2500);
});

// Wait for the DOM to be fully loaded
// Wait for the DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    // Get all elements with class 'error-alert'
    const errorAlerts = document.getElementsByClassName('error-alert');
    
    // Convert HTMLCollection to Array and iterate through each alert
    Array.from(errorAlerts).forEach(function(alert) {
        // Set a timeout to hide the alert after 2.5 seconds
        setTimeout(function() {
            // Add fade-out effect
            alert.style.transition = 'opacity 0.5s ease';
            alert.style.opacity = '0';
            
            // Remove the element from DOM after fade completes
            setTimeout(function() {
                alert.parentNode.removeChild(alert);
            }, 500);
        }, 2500);
    });
});







