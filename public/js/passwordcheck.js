/* Signup Password checking */
document.addEventListener('DOMContentLoaded', function() {
    // Get references to password fields
    const password1 = document.getElementById('signup_password_1');
    const password2 = document.getElementById('signup_password_2');
    const form = password1.closest('form');
    
    // Password strength indicators
    let password1Feedback = document.createElement('div');
    password1Feedback.className = 'password-feedback mt-1';
    password1.parentNode.appendChild(password1Feedback);
    
    let password2Feedback = document.createElement('div');
    password2Feedback.className = 'password-feedback mt-1';
    password2.parentNode.appendChild(password2Feedback);
    
    // Function to check if password meets all criteria
    function validatePasswordStrength(password) {
        // Create result object to track which criteria are met
        const result = {
            valid: false,
            hasLowercase: /[a-z]/.test(password),
            hasUppercase: /[A-Z]/.test(password),
            hasNumber: /\d/.test(password),
            hasSpecial: /[!@#$%^&*()_+\-=\[\]{};':\"\\|,.<>\/?]/.test(password),
            isLongEnough: password.length >= 8
        };
        
        // Password is valid if all criteria are met
        result.valid = result.hasLowercase && result.hasUppercase && 
                       result.hasNumber && result.hasSpecial && result.isLongEnough;
        
        return result;
    }
    
    // Function to check if passwords match
    function passwordsMatch() {
        return password1.value === password2.value && password1.value !== '';
    }
    
    // Update feedback for password1
    function updatePassword1Feedback() {
        const result = validatePasswordStrength(password1.value);
        let feedback = '';
        
        if (!result.isLongEnough) {
            feedback += '<div class="text-danger">Password must be at least 8 characters</div>';
        }
        if (!result.hasLowercase) {
            feedback += '<div class="text-danger">Missing lowercase letter</div>';
        }
        if (!result.hasUppercase) {
            feedback += '<div class="text-danger">Missing uppercase letter</div>';
        }
        if (!result.hasNumber) {
            feedback += '<div class="text-danger">Missing number</div>';
        }
        if (!result.hasSpecial) {
            feedback += '<div class="text-danger mb-3">Missing special character</div>';
        }
        
        if (result.valid) {
            feedback = '<div class="text-success">Password meets all requirements</div>';
        }
        
        password1Feedback.innerHTML = feedback;
        
        // Set custom validity for form validation
        if (result.valid) {
            password1.setCustomValidity('');
        } else {
            password1.setCustomValidity('Password does not meet all requirements');
        }
    }
    
    // Update feedback for password2
    function updatePassword2Feedback() {
        if (password2.value === '') {
            password2Feedback.innerHTML = '';
            password2.setCustomValidity('');
            return;
        }
        
        if (passwordsMatch()) {
            password2Feedback.innerHTML = '<div class="text-success">Passwords match</div>';
            password2.setCustomValidity('');
        } else {
            password2Feedback.innerHTML = '<div class="text-danger">Passwords do not match</div>';
            password2.setCustomValidity('Passwords do not match');
        }
    }
    
    // Add event listeners for real-time validation
    password1.addEventListener('input', function() {
        updatePassword1Feedback();
        if (password2.value !== '') {
            updatePassword2Feedback();
        }
    });
    
    password2.addEventListener('input', updatePassword2Feedback);
    
    // Form submission validation
    if (form) {
        form.addEventListener('submit', function(event) {
            const password1Valid = validatePasswordStrength(password1.value).valid;
            const password2Valid = passwordsMatch();
            
            if (!password1Valid || !password2Valid) {
                event.preventDefault();
                
                // Update feedback one last time
                updatePassword1Feedback();
                updatePassword2Feedback();
                
                // Scroll to and focus the first problematic field
                if (!password1Valid) {
                    password1.focus();
                } else {
                    password2.focus();
                }
            }
        });
    }
    
    // Initialize feedback on page load
    updatePassword1Feedback();
});