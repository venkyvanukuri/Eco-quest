/* Travel JS */
document.addEventListener("DOMContentLoaded", function () {
  // Custom Select Logic
  document.querySelectorAll('.custom-select-wrapper').forEach(wrapper => {
      const customSelect = wrapper.querySelector('.custom-select');
      const customOptions = wrapper.querySelector('.custom-options');
      const hiddenSelect = wrapper.querySelector('select');
      const options = wrapper.querySelectorAll('.custom-option');

      // Store the currently selected value
      let currentSelectedValue = hiddenSelect.value;

      // Toggle options visibility on click
      customSelect.addEventListener('click', () => {
          customOptions.classList.toggle('show');
      });

      // Handle option selection
      options.forEach(option => {
          option.addEventListener('click', () => {
              const value = option.getAttribute('data-value');
              const text = option.textContent;
              
              // If clicking the same option that's already selected, reset it
              if (value === currentSelectedValue) {
                  // Get the default text from the disabled option
                  const defaultOption = hiddenSelect.querySelector('option[disabled]');
                  const defaultText = defaultOption ? defaultOption.textContent : 'Select';
                  
                  // Reset to default
                  customSelect.textContent = defaultText;
                  hiddenSelect.value = '';
                  currentSelectedValue = '';
              } else {
                  // Set to new selection
                  customSelect.textContent = text;
                  hiddenSelect.value = value;
                  currentSelectedValue = value;
              }

              // Trigger change event to update visibility
              hiddenSelect.dispatchEvent(new Event('change', { bubbles: true }));

              // Close options
              customOptions.classList.remove('show');
          });
      });

      // Close options if clicking outside
      document.addEventListener('click', (e) => {
          if (!wrapper.contains(e.target)) {
              customOptions.classList.remove('show');
          }
      });
  });

  // Function to remove "required" from inputs inside a section
  function removeRequiredAttributes(container) {
      if (container) {
          container.querySelectorAll("input, select").forEach(input => {
              input.removeAttribute("required");
          });
      }
  }

  // Function to add "required" to inputs inside a section
  function addRequiredAttributes(container) {
      if (container) {
          container.querySelectorAll("input, select").forEach(input => {
              input.setAttribute("required", "true");
          });
      }
  }

  // Update visibility of dependent fields and manage required attributes
  function updateFieldVisibility() {
      const transport_type = document.getElementById('transport_type').value;
      const vehicle_type = document.getElementById('vehicle_type')?.value;
      const engine_type = document.getElementById('engine_type')?.value;
      const public_vehicle_type = document.getElementById('public_vehicle_type')?.value;

      // Transport Type Fields
      const personalTransportFields = document.getElementById('personalTransportFields');
      const publicTransportFields = document.getElementById('publicTransportFields');
      if (transport_type === 'personal_transport') {
          personalTransportFields.classList.remove('hidden');
          publicTransportFields.classList.add('hidden');
          addRequiredAttributes(personalTransportFields);
          removeRequiredAttributes(publicTransportFields);
      } else if (transport_type === 'public_transport') {
          personalTransportFields.classList.add('hidden');
          publicTransportFields.classList.remove('hidden');
          removeRequiredAttributes(personalTransportFields);
          addRequiredAttributes(publicTransportFields);
      } else {
          personalTransportFields.classList.add('hidden');
          publicTransportFields.classList.add('hidden');
          removeRequiredAttributes(personalTransportFields);
          removeRequiredAttributes(publicTransportFields);
      }

      // Personal Transport Fields
      const fuelPetroleumFields = document.getElementById('fuel-PetroleumFields');
      const fuelElectricityFields = document.getElementById('fuel-ElectricityFields');
      if (transport_type === 'personal_transport' && engine_type) {
          if (engine_type === 'electric') {
              fuelElectricityFields.classList.remove('hidden');
              fuelPetroleumFields.classList.add('hidden');
              addRequiredAttributes(fuelElectricityFields);
              removeRequiredAttributes(fuelPetroleumFields);
          } else {
              fuelElectricityFields.classList.add('hidden');
              fuelPetroleumFields.classList.remove('hidden');
              removeRequiredAttributes(fuelElectricityFields);
              addRequiredAttributes(fuelPetroleumFields);
          }
      } else {
          fuelElectricityFields.classList.add('hidden');
          fuelPetroleumFields.classList.add('hidden');
          removeRequiredAttributes(fuelElectricityFields);
          removeRequiredAttributes(fuelPetroleumFields);
      }

      // Public Transport Fields
      const selectedVehicleBus = document.getElementById('selectedVehicleBus');
      if (transport_type === 'public_transport' && public_vehicle_type) {
          if (public_vehicle_type === 'bus') {
              selectedVehicleBus.classList.remove('hidden');
              addRequiredAttributes(selectedVehicleBus);
          } else {
              selectedVehicleBus.classList.add('hidden');
              removeRequiredAttributes(selectedVehicleBus);
          }
      } else {
          selectedVehicleBus.classList.add('hidden');
          removeRequiredAttributes(selectedVehicleBus);
      }

      // Always required fields (when their sections are visible)
      ['personal_distance_travelled', 'no_of_passengers_1'].forEach(fieldId => {
          const field = document.getElementById(fieldId);
          if (field) {
              field.required = transport_type === 'personal_transport';
          }
      });

      ['public_distance_travelled'].forEach(fieldId => {
          const field = document.getElementById(fieldId);
          if (field) {
              field.required = transport_type === 'public_transport';
          }
      });
  }

  // Attach change listeners to hidden selects
  const transportDropdown = document.getElementById("transport_type");
  const engine_typeDropdown = document.getElementById("engine_type");
  const publicVehicleDropdown = document.getElementById("public_vehicle_type");

  transportDropdown.addEventListener("change", updateFieldVisibility);
  engine_typeDropdown?.addEventListener("change", updateFieldVisibility);
  publicVehicleDropdown?.addEventListener("change", updateFieldVisibility);

  // Initial call to set visibility based on default values
  updateFieldVisibility();

  // Custom Number Input Logic
  document.querySelectorAll('.custom-number-input').forEach(inputWrapper => {
      const input = inputWrapper.querySelector('input');
      const upArrow = inputWrapper.querySelector('.arrow-up');
      const downArrow = inputWrapper.querySelector('.arrow-down');

      upArrow.addEventListener('click', () => {
          input.stepUp();
          input.dispatchEvent(new Event('input'));
      });

      downArrow.addEventListener('click', () => {
          if (input.valueAsNumber > parseFloat(input.min)) {
              input.stepDown();
              input.dispatchEvent(new Event('input'));
          }
      });

      input.addEventListener('input', () => {
          if (input.valueAsNumber < parseFloat(input.min)) {
              input.value = input.min;
          }
      });
  });
});


/* Food JS */
document.addEventListener('DOMContentLoaded', function() {
  // Keep all your existing setup code
  
  // Handle meal type multi-select
  setupMultiSelect('#meal-section .custom-select', '#meal-section .custom-option', '#meal_type[]');
  
  // Handle breakfast type multi-select
  setupMultiSelect('#breakfastDropdown-section .custom-select', '#breakfastDropdown-section .custom-option', '#breakfast_type[]');
  
  // Handle lunch type single-select
  setupSingleSelect('#lunchDropdown-section .custom-select', '#lunchDropdown-section .custom-option', '#lunch_type');
  
  // Handle dinner type single-select
  setupSingleSelect('#dinnerDropdown_section .custom-select', '#dinnerDropdown_section .custom-option', '#dinner_type');
  
  // Handle upma quantity select (single select)
  setupSingleSelect('#breakfast-upma-section .custom-select', '#breakfast-upma-section .custom-option', '#breakfast_upma_quantity');
  
  // Handle rice quantity select (single select)
  setupSingleSelect('#lunch-rice-section .custom-select', '#lunch-rice-section .custom-option', '#lunch_rice_quantity');
  
  // Handle dinner rice quantity select (single select)
  setupSingleSelect('#dinner-rice-section .custom-select', '#dinner-rice-section .custom-option', '#dinner_rice_quantity');
  
  // Handle dinner upma quantity select (single select)
  setupSingleSelect('#dinner-upma-section .custom-select', '#dinner-upma-section .custom-option', '#dinner_upma_quantity');
  
  // Handle curry type multi-select
  setupMultiSelect('#lunch-curry-section .custom-select', '#lunch-curry-section .custom-option', '#lunch_curry_type[]');
  
  // Handle dinner curry type multi-select
  setupMultiSelect('#dinner-curry-section .custom-select', '#dinner-curry-section .custom-option', '#dinner_curry_type[]');
  
  // Handle veg curry multi-select
  setupMultiSelect('#lunch-vegCurry-section .custom-select', '#lunch-vegCurry-section .custom-option', '#lunch_veg_curry[]');
  
  // Handle dinner veg curry multi-select
  setupMultiSelect('#dinner-vegCurry-section .custom-select', '#dinner-vegCurry-section .custom-option', '#dinner_veg_curry[]');
  
  // Handle non-veg curry multi-select
  setupMultiSelect('#lunch-nonVegCurry-section .custom-select', '#lunch-nonVegCurry-section .custom-option', '#lunch_non_veg_curry[]');
  
  // Handle dinner non-veg curry multi-select
  setupMultiSelect('#dinner-nonVegCurry-section .custom-select', '#dinner-nonVegCurry-section .custom-option', '#dinner_non_veg_curry[]');
  
  // Handle others type multi-select
  setupMultiSelect('#othersDropdown-section .custom-select', '#othersDropdown-section .custom-option', '#others_type[]');
  
  // Setup others related selections
  setupSingleSelect('#cereals-section .custom-select', '#cereals-section .custom-option', '#cereals_quantity');
  
  // Handle fruits multi-select (in fruitsDropdown-section)
  setupMultiSelect('#fruitsDropdown-section .custom-select', '#fruitsDropdown-section .custom-option', '#fruit_select[]');
  
  // Handle fruits quantity single-select (in fruitsQuantity-section)
  setupSingleSelect('#fruitsQuantity-section .custom-select', '#fruitsQuantity-section .custom-option', '#fruits_quantity');
  
  // Handle milk size single-select
  setupSingleSelect('#milk-section .custom-select', '#milk-section .custom-option', '#milk_size');
  
  // Initially hide all sections
  document.getElementById('breakfast-section').classList.add('hidden');
  document.getElementById('lunch-section').classList.add('hidden');
  document.getElementById('dinner-section').classList.add('hidden');
  document.getElementById('others-section').classList.add('hidden');
  document.getElementById('othersDropdown-section').classList.add('hidden');
  
  // Hide all breakfast subsections initially
  const breakfastSubsections = [
    'breakfast-chapati-section',
    'breakfast-dosa-section',
    'breakfast-idli-section',
    'breakfast-parotta-section',
    'breakfast-upma-section',
    'breakfast-vada-section'
  ];
  
  breakfastSubsections.forEach(sectionId => {
    document.getElementById(sectionId).classList.add('hidden');
  });
  
  // Hide all lunch subsections initially
  const lunchSubsections = [
    'lunch-rice-section',
    'lunch-chapati-section',
    'lunch-curry-section',
    'lunch-vegCurry-section',
    'lunch-nonVegCurry-section',
    'lunch-curryQuantity-section'
  ];
  
  lunchSubsections.forEach(sectionId => {
    document.getElementById(sectionId).classList.add('hidden');
  });
  
  // Hide all dinner subsections initially
  const dinnerSubsections = [
    'dinner-rice-section',
    'dinner-chapati-section',
    'dinner-curry-section',
    'dinner-vegCurry-section',
    'dinner-nonVegCurry-section',
    'dinner-curryQuantity-section',
    'dinner-dosa-section',
    'dinner-idli-section',
    'dinner-parotta-section',
    'dinner-upma-section',
    'dinner-vada-section'
  ];
  
  dinnerSubsections.forEach(sectionId => {
    document.getElementById(sectionId).classList.add('hidden');
  });
  
  // Hide all others subsections initially
  const othersSubsections = [
    'biscuits-section',
    'bread-section',
    'cereals-section',
    'chocolates-section',
    'eggs-section',
    'fruitsDropdown-section',
    'fruitsQuantity-section',
    'milk-section'
  ];
  
  othersSubsections.forEach(sectionId => {
    document.getElementById(sectionId).classList.add('hidden');
  });
  
  // Show/hide breakfast section based on meal selection
  const mealOptions = document.querySelectorAll('#meal-section .custom-option');
  mealOptions.forEach(option => {
    option.addEventListener('click', function() {
      const value = this.getAttribute('data-value');
      
      // Handle breakfast selection
      if (value === 'breakfast') {
        const breakfastSection = document.getElementById('breakfast-section');
        if (this.classList.contains('selected')) {
          breakfastSection.classList.remove('hidden');
          document.getElementById('breakfastDropdown-section').classList.remove('hidden');
          // Make breakfast dropdown required
          const breakfastSelect = document.getElementById('breakfast_type[]');
          if (breakfastSelect) {
            breakfastSelect.setAttribute('required', '');
          }
        } else {
          breakfastSection.classList.add('hidden');
          // Remove requirements for breakfast section
          const breakfastSelect = document.getElementById('breakfast_type[]');
          if (breakfastSelect) {
            breakfastSelect.removeAttribute('required');
          }
          // Remove requirements for all breakfast subsections and hide them
          breakfastSubsections.forEach(sectionId => {
            document.getElementById(sectionId).classList.add('hidden');
            const selects = document.querySelectorAll(`#${sectionId} select`);
            selects.forEach(select => {
              select.removeAttribute('required');
            });
          });
        }
      }
      
      // Handle lunch selection
      if (value === 'lunch') {
        const lunchSection = document.getElementById('lunch-section');
        if (this.classList.contains('selected')) {
          lunchSection.classList.remove('hidden');
          document.getElementById('lunchDropdown-section').classList.remove('hidden');
          // Make lunch dropdown required
          const lunchSelect = document.getElementById('lunch_type');
          if (lunchSelect) {
            lunchSelect.setAttribute('required', '');
          }
        } else {
          lunchSection.classList.add('hidden');
          // Remove requirements for lunch section
          const lunchSelect = document.getElementById('lunch_type');
          if (lunchSelect) {
            lunchSelect.removeAttribute('required');
          }
          // Remove requirements for all lunch subsections and hide them
          lunchSubsections.forEach(sectionId => {
            document.getElementById(sectionId).classList.add('hidden');
            const selects = document.querySelectorAll(`#${sectionId} select`);
            selects.forEach(select => {
              select.removeAttribute('required');
            });
          });
        }
      }
      
      // Handle dinner selection
      if (value === 'dinner') {
        const dinnerSection = document.getElementById('dinner-section');
        if (this.classList.contains('selected')) {
          dinnerSection.classList.remove('hidden');
          document.getElementById('dinnerDropdown_section').classList.remove('hidden');
          // Make dinner dropdown required
          const dinnerSelect = document.getElementById('dinner_type');
          if (dinnerSelect) {
            dinnerSelect.setAttribute('required', '');
          }
        } else {
          dinnerSection.classList.add('hidden');
          // Remove requirements for dinner section
          const dinnerSelect = document.getElementById('dinner_type');
          if (dinnerSelect) {
            dinnerSelect.removeAttribute('required');
          }
          // Remove requirements for all dinner subsections and hide them
          dinnerSubsections.forEach(sectionId => {
            document.getElementById(sectionId).classList.add('hidden');
            const selects = document.querySelectorAll(`#${sectionId} select`);
            selects.forEach(select => {
              select.removeAttribute('required');
            });
          });
        }
      }
      
      // Handle others selection
      if (value === 'others') {
        const othersSection = document.getElementById('others-section');
        const othersDropdownSection = document.getElementById('othersDropdown-section');
        
        if (this.classList.contains('selected')) {
          othersSection.classList.remove('hidden');
          othersDropdownSection.classList.remove('hidden');
          // Make others dropdown required
          const othersSelect = document.getElementById('others_type[]');
          if (othersSelect) {
            othersSelect.setAttribute('required', '');
          }
        } else {
          othersSection.classList.add('hidden');
          othersDropdownSection.classList.add('hidden');
          // Remove requirements for others section
          const othersSelect = document.getElementById('others_type[]');
          if (othersSelect) {
            othersSelect.removeAttribute('required');
          }
          // Remove requirements for all others subsections and hide them
          othersSubsections.forEach(sectionId => {
            document.getElementById(sectionId).classList.add('hidden');
            const selects = document.querySelectorAll(`#${sectionId} select`);
            selects.forEach(select => {
              select.removeAttribute('required');
            });
          });
        }
      }
    });
  });
  
  // Show/hide specific breakfast subsections based on breakfast type selection
  const breakfastOptions = document.querySelectorAll('#breakfastDropdown-section .custom-option');
  breakfastOptions.forEach(option => {
    option.addEventListener('click', function() {
      const value = this.getAttribute('data-value');
      const targetSection = document.getElementById(`breakfast-${value}-section`);
      
      // Toggle visibility based on selection state
      if (this.classList.contains('selected')) {
        targetSection.classList.remove('hidden');
        // Make select fields in this section required
        const selectElements = targetSection.querySelectorAll('select');
        selectElements.forEach(select => {
          select.setAttribute('required', '');
        });
      } else {
        targetSection.classList.add('hidden');
        // Remove required attributes
        const selectElements = targetSection.querySelectorAll('select');
        selectElements.forEach(select => {
          select.removeAttribute('required');
        });
      }
    });
  });
  
  // Show/hide specific lunch subsections based on lunch type selection
  const lunchOptions = document.querySelectorAll('#lunchDropdown-section .custom-option');
  lunchOptions.forEach(option => {
    option.addEventListener('click', function() {
      const value = this.getAttribute('data-value');
      
      // Hide all lunch subsections first (except the dropdown section)
      lunchSubsections.forEach(sectionId => {
        if (sectionId !== 'lunchDropdown-section') {
          document.getElementById(sectionId).classList.add('hidden');
          // Remove required attributes
          const selectElements = document.querySelectorAll(`#${sectionId} select`);
          selectElements.forEach(select => {
            select.removeAttribute('required');
          });
        }
      });
      
      // Show selected option sections
      if (value === 'rice') {
        document.getElementById('lunch-rice-section').classList.remove('hidden');
        document.getElementById('lunch-curry-section').classList.remove('hidden');
        document.getElementById('lunch-curryQuantity-section').classList.remove('hidden');
        // Make fields in these sections required
        document.getElementById('lunch_rice_quantity').setAttribute('required', '');
        document.getElementById('lunch_curry_type[]').setAttribute('required', '');
      } else if (value === 'chapati') {
        document.getElementById('lunch-chapati-section').classList.remove('hidden');
        document.getElementById('lunch-curry-section').classList.remove('hidden');
        document.getElementById('lunch-curryQuantity-section').classList.remove('hidden');
        // Make fields in these sections required
        const chapatiForms = document.getElementById('lunch-chapati-section').querySelectorAll('select');
        chapatiForms.forEach(select => select.setAttribute('required', ''));
        document.getElementById('lunch_curry_type[]').setAttribute('required', '');
      }
    });
  });
  
  // Show/hide specific dinner subsections based on dinner type selection
  const dinnerOptions = document.querySelectorAll('#dinnerDropdown_section .custom-option');
  dinnerOptions.forEach(option => {
    option.addEventListener('click', function() {
      const value = this.getAttribute('data-value');
      
      // Hide all dinner subsections first (except the dropdown section)
      dinnerSubsections.forEach(sectionId => {
        if (sectionId !== 'dinnerDropdown_section') {
          document.getElementById(sectionId).classList.add('hidden');
          // Remove required attributes
          const selectElements = document.querySelectorAll(`#${sectionId} select`);
          selectElements.forEach(select => {
            select.removeAttribute('required');
          });
        }
      });
      
      // Show selected option sections based on the dinner type
      if (value === 'rice') {
        document.getElementById('dinner-rice-section').classList.remove('hidden');
        document.getElementById('dinner-curry-section').classList.remove('hidden');
        document.getElementById('dinner-curryQuantity-section').classList.remove('hidden');
        // Make fields in these sections required
        document.getElementById('dinner_rice_quantity').setAttribute('required', '');
        document.getElementById('dinner_curry_type[]').setAttribute('required', '');
      } else if (value === 'chapati') {
        document.getElementById('dinner-chapati-section').classList.remove('hidden');
        document.getElementById('dinner-curry-section').classList.remove('hidden');
        document.getElementById('dinner-curryQuantity-section').classList.remove('hidden');
        // Make fields in these sections required
        const chapatiForms = document.getElementById('dinner-chapati-section').querySelectorAll('select');
        chapatiForms.forEach(select => select.setAttribute('required', ''));
        document.getElementById('dinner_curry_type[]').setAttribute('required', '');
      } else if (value === 'dosa') {
        document.getElementById('dinner-dosa-section').classList.remove('hidden');
        // Make fields in this section required
        const dosaForms = document.getElementById('dinner-dosa-section').querySelectorAll('select');
        dosaForms.forEach(select => select.setAttribute('required', ''));
      } else if (value === 'idli') {
        document.getElementById('dinner-idli-section').classList.remove('hidden');
        // Make fields in this section required
        const idliForms = document.getElementById('dinner-idli-section').querySelectorAll('select');
        idliForms.forEach(select => select.setAttribute('required', ''));
      } else if (value === 'parotta') {
        document.getElementById('dinner-parotta-section').classList.remove('hidden');
        // Make fields in this section required
        const parottaForms = document.getElementById('dinner-parotta-section').querySelectorAll('select');
        parottaForms.forEach(select => select.setAttribute('required', ''));
      } else if (value === 'upma') {
        document.getElementById('dinner-upma-section').classList.remove('hidden');
        // Make fields in this section required
        document.getElementById('dinner_upma_quantity').setAttribute('required', '');
      } else if (value === 'vada') {
        document.getElementById('dinner-vada-section').classList.remove('hidden');
        // Make fields in this section required
        const vadaForms = document.getElementById('dinner-vada-section').querySelectorAll('select');
        vadaForms.forEach(select => select.setAttribute('required', ''));
      }
    });
  });
  
  // Show/hide veg or non-veg curry sections based on curry type selection
  const curryTypeOptions = document.querySelectorAll('#lunch-curry-section .custom-option');
  curryTypeOptions.forEach(option => {
    option.addEventListener('click', function() {
      const value = this.getAttribute('data-value');
      
      // Toggle visibility based on selection state
      if (value === 'veg') {
        if (this.classList.contains('selected')) {
          document.getElementById('lunch-vegCurry-section').classList.remove('hidden');
          // Make fields in this section required
          document.getElementById('lunch_veg_curry[]').setAttribute('required', '');
        } else {
          document.getElementById('lunch-vegCurry-section').classList.add('hidden');
          // Remove required attributes
          document.getElementById('lunch_veg_curry[]').removeAttribute('required');
        }
      } else if (value === 'non_veg') {
        if (this.classList.contains('selected')) {
          document.getElementById('lunch-nonVegCurry-section').classList.remove('hidden');
          // Make fields in this section required
          document.getElementById('lunch_non_veg_curry[]').setAttribute('required', '');
        } else {
          document.getElementById('lunch-nonVegCurry-section').classList.add('hidden');
          // Remove required attributes
          document.getElementById('lunch_non_veg_curry[]').removeAttribute('required');
        }
      }
    });
  });
  
  // Show/hide dinner veg or non-veg curry sections based on curry type selection
  const dinnerCurryTypeOptions = document.querySelectorAll('#dinner-curry-section .custom-option');
  dinnerCurryTypeOptions.forEach(option => {
    option.addEventListener('click', function() {
      const value = this.getAttribute('data-value');
      
      // Toggle visibility based on selection state
      if (value === 'veg') {
        if (this.classList.contains('selected')) {
          document.getElementById('dinner-vegCurry-section').classList.remove('hidden');
          // Make fields in this section required
          document.getElementById('dinner_veg_curry[]').setAttribute('required', '');
        } else {
          document.getElementById('dinner-vegCurry-section').classList.add('hidden');
          // Remove required attributes
          document.getElementById('dinner_veg_curry[]').removeAttribute('required');
        }
      } else if (value === 'non_veg') {
        if (this.classList.contains('selected')) {
          document.getElementById('dinner-nonVegCurry-section').classList.remove('hidden');
          // Make fields in this section required
          document.getElementById('dinner_non_veg_curry[]').setAttribute('required', '');
        } else {
          document.getElementById('dinner-nonVegCurry-section').classList.add('hidden');
          // Remove required attributes
          document.getElementById('dinner_non_veg_curry[]').removeAttribute('required');
        }
      }
    });
  });
  
  // Show/hide specific others subsections based on others type selection
  const othersTypeOptions = document.querySelectorAll('#othersDropdown-section .custom-option');
  othersTypeOptions.forEach(option => {
    option.addEventListener('click', function() {
      const value = this.getAttribute('data-value');
      
      // Use setTimeout to ensure this runs after the class is toggled by setupMultiSelect
      setTimeout(() => {
        if (value === 'fruits') {
          // For fruits, we need to show both fruits-related sections
          if (this.classList.contains('selected')) {
            document.getElementById('fruitsDropdown-section').classList.remove('hidden');
            document.getElementById('fruitsQuantity-section').classList.remove('hidden');
            // Make fields in these sections required
            document.getElementById('fruit_select[]').setAttribute('required', '');
            document.getElementById('fruits_quantity').setAttribute('required', '');
          } else {
            document.getElementById('fruitsDropdown-section').classList.add('hidden');
            document.getElementById('fruitsQuantity-section').classList.add('hidden');
            // Remove required attributes
            document.getElementById('fruit_select[]').removeAttribute('required');
            document.getElementById('fruits_quantity').removeAttribute('required');
          }
        } else {
          // For other options, show the respective section
          const targetSection = document.getElementById(`${value}-section`);
          if (targetSection) {
            if (this.classList.contains('selected')) {
              targetSection.classList.remove('hidden');
              // Make fields in this section required
              const selectElements = targetSection.querySelectorAll('select');
              selectElements.forEach(select => {
                select.setAttribute('required', '');
              });
            } else {
              targetSection.classList.add('hidden');
              // Remove required attributes
              const selectElements = targetSection.querySelectorAll('select');
              selectElements.forEach(select => {
                select.removeAttribute('required');
              });
            }
          }
        }
      }, 0);
    });
  });
  
  // Multi-select setup function
  function setupMultiSelect(selectSelector, optionSelector, hiddenSelectId) {
    const customSelect = document.querySelector(selectSelector);
    const customOptions = document.querySelectorAll(optionSelector);
    const hiddenSelect = document.getElementById(hiddenSelectId.substring(1));
    
    if (!customSelect || !hiddenSelect) return; // Skip if elements don't exist
    
    // Set default text attribute
    customSelect.setAttribute('data-default-text', customSelect.textContent);
    
    // Toggle dropdown when clicking on the custom select
    customSelect.addEventListener('click', function() {
      const customOptionsContainer = this.nextElementSibling;
      customOptionsContainer.style.display = 
        customOptionsContainer.style.display === 'block' ? 'none' : 'block';
    });
    
    // Handle option selection
    customOptions.forEach(option => {
      option.addEventListener('click', function(e) {
        e.stopPropagation(); // Prevent dropdown from closing
        
        // Toggle selected state
        this.classList.toggle('selected');
        
        // Update the hidden select to match
        const value = this.getAttribute('data-value');
        const correspondingOption = Array.from(hiddenSelect.options).find(opt => opt.value === value);
        
        if (correspondingOption) {
          correspondingOption.selected = this.classList.contains('selected');
        }
        
        // Update the display text with all selected options
        updateSelectText(selectSelector, optionSelector);
        
        // Validate that at least one option is selected if required
        validateMultiSelect(customSelect, customOptions, hiddenSelect);
      });
    });
  }
  
  // Function to validate multi-select
  function validateMultiSelect(customSelect, customOptions, hiddenSelect) {
    // Check if at least one option is selected
    const hasSelection = Array.from(customOptions).some(opt => opt.classList.contains('selected'));
    
    if (hasSelection) {
      customSelect.classList.remove('invalid');
      if (hiddenSelect.hasAttribute('required')) {
        // At least one option is selected, which satisfies the required attribute
      }
    } else {
      customSelect.classList.add('invalid');
    }
  }
  
  // Single-select setup function
  function setupSingleSelect(selectSelector, optionSelector, hiddenSelectId) {
    const customSelect = document.querySelector(selectSelector);
    const customOptions = document.querySelectorAll(optionSelector);
    const hiddenSelect = document.getElementById(hiddenSelectId.substring(1));
    
    if (!customSelect || !hiddenSelect) return; // Skip if elements don't exist
    
    // Set default text attribute
    customSelect.setAttribute('data-default-text', customSelect.textContent);
    
    // Toggle dropdown when clicking on the custom select
    customSelect.addEventListener('click', function() {
      const customOptionsContainer = this.nextElementSibling;
      customOptionsContainer.style.display = 
        customOptionsContainer.style.display === 'block' ? 'none' : 'block';
    });
    
    // Handle option selection
    customOptions.forEach(option => {
      option.addEventListener('click', function(e) {
        e.stopPropagation(); // Prevent dropdown from closing
        
        // Remove selected class from all options
        customOptions.forEach(opt => opt.classList.remove('selected'));
        
        // Set selected state for clicked option
        this.classList.add('selected');
        
        // Update the hidden select
        const value = this.getAttribute('data-value');
        hiddenSelect.value = value;
        
        // Update the display text
        customSelect.textContent = this.textContent;
        
        // Hide the dropdown
        this.parentElement.style.display = 'none';
        
        // If this field is required, it's now valid since an option was selected
        customSelect.classList.remove('invalid');
      });
    });
  }
  
  // Function to update the select's text for multi-select
  function updateSelectText(selectSelector, optionSelector) {
    const customSelect = document.querySelector(selectSelector);
    const selectedOptions = Array.from(document.querySelectorAll(optionSelector))
      .filter(option => option.classList.contains('selected'))
      .map(option => option.textContent);
    
    if (selectedOptions.length === 0) {
      customSelect.textContent = customSelect.getAttribute('data-default-text') || 'Select';
    } else {
      customSelect.textContent = selectedOptions.join(', ');
    }
  }
  
  // Add form submission validation
  const form = document.querySelector('form');
  if (form) {
    form.addEventListener('submit', function(e) {
      let isValid = true;
      
      // Check all visible required selects to ensure they have a value
      const visibleSections = Array.from(document.querySelectorAll('div:not(.hidden)'));
      
      visibleSections.forEach(section => {
        const selectElements = section.querySelectorAll('select[required]');
        
        selectElements.forEach(select => {
          // For standard select elements
          if (!select.multiple && (!select.value || select.value === '')) {
            isValid = false;
            // Find corresponding custom select
            const customSelectWrapper = section.querySelector('.custom-select-wrapper');
            if (customSelectWrapper) {
              const customSelect = customSelectWrapper.querySelector('.custom-select');
              if (customSelect) {
                customSelect.classList.add('invalid');
              }
            }
          }
          
          // For multi-select elements
          if (select.multiple) {
            const hasSelectedOption = Array.from(select.options).some(option => option.selected);
            if (!hasSelectedOption) {
              isValid = false;
              // Find corresponding custom select
              const customSelectId = select.id;
              const customSelectWrapper = document.querySelector(`.custom-select-wrapper [data-for="${customSelectId}"]`);
              if (customSelectWrapper) {
                const customSelect = customSelectWrapper.querySelector('.custom-select');
                if (customSelect) {
                  customSelect.classList.add('invalid');
                }
              }
            }
          }
        });
      });
      
      // Prevent form submission if validation fails
      if (!isValid) {
        e.preventDefault();
        // Scroll to the first invalid field
        const firstInvalid = document.querySelector('.invalid');
        if (firstInvalid) {
          firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    });
  }
  
  // Close the dropdown when clicking outside
  document.addEventListener('click', function(e) {
    if (!e.target.closest('.custom-select-wrapper')) {
      document.querySelectorAll('.custom-options').forEach(el => {
        el.style.display = 'none';
      });
    }
  });
  
  // Add some CSS for invalid fields
  const style = document.createElement('style');
  style.textContent = `
    .invalid {
      border: 2px solid var(--error) !important;
      background-color: rgba(255, 0, 0, 0.05) !important;
    }
    .required-field:after {
      content: " *";
      color: red;
    }
  `;
  document.head.appendChild(style);

  function toggleRequiredForInputs(sectionId, makeRequired) {
    const section = document.getElementById(sectionId);
    if (!section) return;
    
    // Handle number inputs 
    const numberInputs = section.querySelectorAll('input[type="number"]');
    numberInputs.forEach(input => {
      if (makeRequired) {
        input.setAttribute('required', '');
      } else {
        input.removeAttribute('required');
      }
    });
  }
  
  // Update the meal type event handlers to handle number inputs
  mealOptions.forEach(option => {
    option.addEventListener('click', function() {
      const value = this.getAttribute('data-value');
      
      // For breakfast
      if (value === 'breakfast') {
        if (this.classList.contains('selected')) {
          // When showing breakfast section, make its number inputs required
          toggleRequiredForInputs('breakfast-section', true);
          breakfastSubsections.forEach(sectionId => {
            // Initially don't make subsection inputs required until they're shown
            toggleRequiredForInputs(sectionId, false);
          });
        } else {
          // When hiding breakfast section, remove required from all its inputs
          toggleRequiredForInputs('breakfast-section', false);
          breakfastSubsections.forEach(sectionId => {
            toggleRequiredForInputs(sectionId, false);
          });
        }
      }
      
      // For lunch
      if (value === 'lunch') {
        if (this.classList.contains('selected')) {
          toggleRequiredForInputs('lunch-section', true);
          lunchSubsections.forEach(sectionId => {
            toggleRequiredForInputs(sectionId, false);
          });
        } else {
          toggleRequiredForInputs('lunch-section', false);
          lunchSubsections.forEach(sectionId => {
            toggleRequiredForInputs(sectionId, false);
          });
        }
      }
      
      // For dinner
      if (value === 'dinner') {
        if (this.classList.contains('selected')) {
          toggleRequiredForInputs('dinner-section', true);
          dinnerSubsections.forEach(sectionId => {
            toggleRequiredForInputs(sectionId, false);
          });
        } else {
          toggleRequiredForInputs('dinner-section', false);
          dinnerSubsections.forEach(sectionId => {
            toggleRequiredForInputs(sectionId, false);
          });
        }
      }
      
      // For others
      if (value === 'others') {
        if (this.classList.contains('selected')) {
          toggleRequiredForInputs('others-section', true);
          othersSubsections.forEach(sectionId => {
            toggleRequiredForInputs(sectionId, false);
          });
        } else {
          toggleRequiredForInputs('others-section', false);
          othersSubsections.forEach(sectionId => {
            toggleRequiredForInputs(sectionId, false);
          });
        }
      }
    });
  });
  
  // Update the breakfast options event handlers
  breakfastOptions.forEach(option => {
    option.addEventListener('click', function() {
      const value = this.getAttribute('data-value');
      const targetSection = document.getElementById(`breakfast-${value}-section`);
      
      if (this.classList.contains('selected')) {
        toggleRequiredForInputs(`breakfast-${value}-section`, true);
      } else {
        toggleRequiredForInputs(`breakfast-${value}-section`, false);
      }
    });
  });
  
  // Update the lunch options event handlers
  lunchOptions.forEach(option => {
    option.addEventListener('click', function() {
      const value = this.getAttribute('data-value');
      
      // Reset all lunch subsections' number inputs
      lunchSubsections.forEach(sectionId => {
        toggleRequiredForInputs(sectionId, false);
      });
      
      // Make visible sections' number inputs required
      if (value === 'rice') {
        toggleRequiredForInputs('lunch-rice-section', true);
        toggleRequiredForInputs('lunch-curry-section', true);
        toggleRequiredForInputs('lunch-curryQuantity-section', true);
      } else if (value === 'chapati') {
        toggleRequiredForInputs('lunch-chapati-section', true);
        toggleRequiredForInputs('lunch-curry-section', true);
        toggleRequiredForInputs('lunch-curryQuantity-section', true);
      }
    });
  });
  
  // Update the dinner options event handlers
  dinnerOptions.forEach(option => {
    option.addEventListener('click', function() {
      const value = this.getAttribute('data-value');
      
      // Reset all dinner subsections' number inputs
      dinnerSubsections.forEach(sectionId => {
        toggleRequiredForInputs(sectionId, false);
      });
      
      // Make visible sections' number inputs required
      if (value === 'rice') {
        toggleRequiredForInputs('dinner-rice-section', true);
        toggleRequiredForInputs('dinner-curry-section', true);
        toggleRequiredForInputs('dinner-curryQuantity-section', true);
      } else if (value === 'chapati') {
        toggleRequiredForInputs('dinner-chapati-section', true);
        toggleRequiredForInputs('dinner-curry-section', true);
        toggleRequiredForInputs('dinner-curryQuantity-section', true);
      } else if (value === 'dosa') {
        toggleRequiredForInputs('dinner-dosa-section', true);
      } else if (value === 'idli') {
        toggleRequiredForInputs('dinner-idli-section', true);
      } else if (value === 'parotta') {
        toggleRequiredForInputs('dinner-parotta-section', true);
      } else if (value === 'upma') {
        toggleRequiredForInputs('dinner-upma-section', true);
      } else if (value === 'vada') {
        toggleRequiredForInputs('dinner-vada-section', true);
      }
    });
  });
  
  // Update the curry type event handlers for lunch
  curryTypeOptions.forEach(option => {
    option.addEventListener('click', function() {
      const value = this.getAttribute('data-value');
      
      if (value === 'veg') {
        toggleRequiredForInputs('lunch-vegCurry-section', this.classList.contains('selected'));
      } else if (value === 'non_veg') {
        toggleRequiredForInputs('lunch-nonVegCurry-section', this.classList.contains('selected'));
      }
    });
  });
  
  // Update the curry type event handlers for dinner
  dinnerCurryTypeOptions.forEach(option => {
    option.addEventListener('click', function() {
      const value = this.getAttribute('data-value');
      
      if (value === 'veg') {
        toggleRequiredForInputs('dinner-vegCurry-section', this.classList.contains('selected'));
      } else if (value === 'non_veg') {
        toggleRequiredForInputs('dinner-nonVegCurry-section', this.classList.contains('selected'));
      }
    });
  });
  
  // Update the others type event handlers
  othersTypeOptions.forEach(option => {
    option.addEventListener('click', function() {
      const value = this.getAttribute('data-value');
      
      setTimeout(() => {
        if (value === 'fruits') {
          toggleRequiredForInputs('fruitsDropdown-section', this.classList.contains('selected'));
          toggleRequiredForInputs('fruitsQuantity-section', this.classList.contains('selected'));
        } else {
          const targetSection = document.getElementById(`${value}-section`);
          if (targetSection) {
            toggleRequiredForInputs(`${value}-section`, this.classList.contains('selected'));
          }
        }
      }, 0);
    });
  });
  
  // Update form validation to check number inputs
  form.addEventListener('submit', function(e) {
    let isValid = true;
    
    // Check all visible required selects and number inputs
    const visibleSections = Array.from(document.querySelectorAll('div:not(.hidden)'));
    
    visibleSections.forEach(section => {
      // Validate select elements (existing code)
      // ...
      
      // Validate number inputs
      const numberInputs = section.querySelectorAll('input[type="number"][required]');
      
      numberInputs.forEach(input => {
        if (!input.value || input.value === '') {
          isValid = false;
          input.classList.add('invalid');
        } else {
          input.classList.remove('invalid');
        }
      });
    });
    
    // Prevent form submission if validation fails
    if (!isValid) {
      e.preventDefault();
      // Scroll to the first invalid field
      const firstInvalid = document.querySelector('.invalid');
      if (firstInvalid) {
        firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  });
});


/* Electronics Js */
document.addEventListener("DOMContentLoaded", () => {
    // Get elements for Device Type
    const deviceTypeSelect = document.getElementById("device_type");
    const deviceTypeWrapper = document.querySelector(".custom-select-wrapper"); // First wrapper for Device Type
    const deviceTypeCustomSelect = deviceTypeWrapper.querySelector(".custom-select");
    const deviceTypeCustomOptions = deviceTypeWrapper.querySelectorAll(".custom-options .custom-option");

    // Get elements for Device Weight
    const deviceWeightInput = document.getElementById("device_weight");
    const deviceWeightLabel = deviceWeightInput.parentElement.previousElementSibling;
    const deviceWeightContainer = deviceWeightInput.parentElement;

    // Get elements for Television Size
    const tvSizeSelect = document.getElementById("television_size");
    const tvSizeWrapper = tvSizeSelect.closest(".custom-select-wrapper"); // Wrapper for Television Size
    const tvSizeCustomSelect = tvSizeWrapper.querySelector(".custom-select");
    const tvSizeCustomOptions = tvSizeWrapper.querySelectorAll(".custom-options .custom-option");
    const tvSizeLabel = tvSizeWrapper.parentElement.previousElementSibling;
    const tvSizeContainer = tvSizeWrapper.parentElement;

    // Initially hide conditional fields
    deviceWeightLabel.style.display = "none";
    deviceWeightContainer.style.display = "none";
    tvSizeLabel.style.display = "none";
    tvSizeContainer.style.display = "none";

    // Function to toggle visibility based on device type
    const toggleFieldsVisibility = () => {
        const selectedDevice = deviceTypeSelect.value;

        // Hide all conditional fields first
        deviceWeightLabel.style.display = "none";
        deviceWeightContainer.style.display = "none";
        tvSizeLabel.style.display = "none";
        tvSizeContainer.style.display = "none";

        // Show Device Weight for mobile or laptop
        if (selectedDevice === "mobile" || selectedDevice === "laptop") {
            deviceWeightLabel.style.display = "block";
            deviceWeightContainer.style.display = "block";
            deviceWeightInput.setAttribute("required", "");
        } else {
            deviceWeightInput.removeAttribute("required");
        }

        // Show Television Size for television
        if (selectedDevice === "television") {
            tvSizeLabel.style.display = "block";
            tvSizeContainer.style.display = "block";
            tvSizeSelect.setAttribute("required", "");
        } else {
            tvSizeSelect.removeAttribute("required");
        }
    };

    // Handle Device Type dropdown clicks
    deviceTypeCustomOptions.forEach(option => {
        option.addEventListener("click", () => {
            const value = option.getAttribute("data-value");
            deviceTypeSelect.value = value;
            deviceTypeCustomSelect.textContent = option.textContent; // Update displayed text
            toggleFieldsVisibility(); // Update visibility based on device type
        });
    });

    // Handle Television Size dropdown clicks
    tvSizeCustomOptions.forEach(option => {
        option.addEventListener("click", () => {
            const value = option.getAttribute("data-value");
            tvSizeSelect.value = value;
            tvSizeCustomSelect.textContent = option.textContent; // Update displayed text
            // Do not call toggleFieldsVisibility here to prevent hiding
        });
    });

    // Add change listener to device type select for other triggers (e.g., keyboard navigation)
    deviceTypeSelect.addEventListener("change", toggleFieldsVisibility);

    // Run initially to set default state
    toggleFieldsVisibility();
});

/* Fashion JS */
document.addEventListener("DOMContentLoaded", () => {
    // Select garment labels and their corresponding dropdowns
    const menGarmentLabel = document.querySelector('label[for="men_garment"]');
    const menGarmentDropdown = menGarmentLabel.nextElementSibling;
    const menGarmentSelect = document.querySelector('#men_garment');
    console.log(menGarmentSelect);
    const womenGarmentLabel = document.querySelector('label[for="women_garment"]');
    const womenGarmentDropdown = womenGarmentLabel.nextElementSibling;
    const womenGarmentSelect = document.querySelector('#women_garment');

    // Initially hide both garment sections
    menGarmentLabel.style.display = "none";
    menGarmentDropdown.style.display = "none";
    womenGarmentLabel.style.display = "none";
    womenGarmentDropdown.style.display = "none";

    // Custom dropdown functionality
    const customSelects = document.querySelectorAll(".custom-select-wrapper");
    customSelects.forEach(wrapper => {
        const select = wrapper.querySelector("select");
        const customSelect = wrapper.querySelector(".custom-select");
        const options = wrapper.querySelector(".custom-options");
        const customOptions = wrapper.querySelectorAll(".custom-option");

        customSelect.addEventListener("click", () => {
            options.style.display = options.style.display === "block" ? "none" : "block";
        });

        customOptions.forEach(option => {
            option.addEventListener("click", () => {
                const value = option.getAttribute("data-value");
                customSelect.textContent = option.textContent;
                select.value = value;
                options.style.display = "none";

                // Toggle garment visibility based on gender selection
                if (select.id === "gender") {
                    if (value === "men") {
                        menGarmentLabel.style.display = "block";
                        menGarmentDropdown.style.display = "block";
                        menGarmentSelect.setAttribute("required", "");
                        womenGarmentLabel.style.display = "none";
                        womenGarmentDropdown.style.display = "none";
                    } else if (value === "women") {
                        menGarmentLabel.style.display = "none";
                        menGarmentDropdown.style.display = "none";
                        womenGarmentLabel.style.display = "block";
                        womenGarmentDropdown.style.display = "block";
                        womenGarmentSelect.setAttribute("required", "");
                    }
                }
            });
        });

        // Close dropdown when clicking outside
        document.addEventListener("click", (e) => {
            if (!wrapper.contains(e.target)) {
                options.style.display = "none";
            }
        });
    });

    // Number input arrows
    const washCountInput = document.getElementById("wash_count");
    const arrowUp = document.querySelector(".arrow-up");
    const arrowDown = document.querySelector(".arrow-down");

    arrowUp.addEventListener("click", () => {
        if (parseFloat(washCountInput.value || 0) < 30) {
            washCountInput.value = (parseFloat(washCountInput.value || 0) + 0.1).toFixed(1);
        }
    });

    arrowDown.addEventListener("click", () => {
        if (parseFloat(washCountInput.value || 0) > 0) {
            washCountInput.value = (parseFloat(washCountInput.value || 0) - 0.1).toFixed(1);
        }
    });
});