// Client-side JavaScript (add this to a separate JS file or in travel.ejs)
document.addEventListener('DOMContentLoaded', function() {
    // Create container for the chart
    const chartContainer = document.createElement('div');
    chartContainer.className = 'chart-container';
    chartContainer.style.width = '100%';
    chartContainer.style.height = '400px';
    chartContainer.style.marginTop = '30px';
    
    // Create canvas for the chart
    const canvas = document.createElement('canvas');
    canvas.id = 'carbonFootprintChart';
    chartContainer.appendChild(canvas);
    
    // Add the chart container to the page
    document.querySelector('main').appendChild(chartContainer);
    
    // Fetch data and create the chart
    fetchDataAndCreateChart();
  });
  
  async function fetchDataAndCreateChart() {
    try {
      const response = await fetch('/travel-data');
      const data = await response.json();
      
      if (data.length === 0) {
        document.getElementById('carbonFootprintChart').parentNode.innerHTML = 
          '<p class="text-center">No travel data available yet. Complete your first travel submission to see your progress.</p>';
        return;
      }
      
      createChart(data);
    } catch (error) {
      console.error('Error:', error);
      document.getElementById('carbonFootprintChart').parentNode.innerHTML = 
        '<p class="text-center">Failed to load chart data. Please try again later.</p>';
    }
  }
  
  function createChart(data) {
    // Process data for the chart
    const dates = data.map(item => formatDate(item.submission_date));
    const carbonFootprints = data.map(item => parseFloat(item.total_cf));
    
    // Calculate cumulative values
    const cumulativeCF = [];
    let sum = 0;
    for (let value of carbonFootprints) {
      sum += value;
      cumulativeCF.push(sum);
    }
    
    // Separate data by transport type
    const personalTransportData = data.filter(item => item.transport_type === 'personal_transport');
    const publicTransportData = data.filter(item => item.transport_type === 'public_transport');
    
    const personalDates = personalTransportData.map(item => formatDate(item.submission_date));
    const personalCF = personalTransportData.map(item => parseFloat(item.total_cf));
    
    const publicDates = publicTransportData.map(item => formatDate(item.submission_date));
    const publicCF = publicTransportData.map(item => parseFloat(item.total_cf));
    
    // Create the chart
    const ctx = document.getElementById('carbonFootprintChart').getContext('2d');
    new Chart(ctx, {
      type: 'line',
      data: {
        labels: dates,
        datasets: [
          {
            label: 'Daily Carbon Footprint',
            data: carbonFootprints,
            borderColor: 'rgba(75, 192, 192, 1)',
            backgroundColor: 'rgba(75, 192, 192, 0.2)',
            borderWidth: 2,
            tension: 0.4
          },
          {
            label: 'Cumulative Carbon Footprint',
            data: cumulativeCF,
            borderColor: 'rgba(153, 102, 255, 1)',
            backgroundColor: 'rgba(153, 102, 255, 0.2)',
            borderWidth: 2,
            tension: 0.4
          },
          {
            label: 'Personal Transport',
            data: personalCF,
            borderColor: 'rgba(255, 99, 132, 1)',
            backgroundColor: 'rgba(255, 99, 132, 0.2)',
            borderWidth: 2,
            tension: 0.4,
            hidden: true
          },
          {
            label: 'Public Transport',
            data: publicCF,
            borderColor: 'rgba(54, 162, 235, 1)',
            backgroundColor: 'rgba(54, 162, 235, 0.2)',
            borderWidth: 2,
            tension: 0.4,
            hidden: true
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            title: {
              display: true,
              text: 'Date'
            }
          },
          y: {
            title: {
              display: true,
              text: 'Carbon Footprint (kg CO₂)'
            },
            beginAtZero: true
          }
        },
        plugins: {
          title: {
            display: true,
            text: 'Your Carbon Footprint Progress',
            font: {
              size: 18
            }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                const label = context.dataset.label || '';
                const value = context.raw.toFixed(2);
                return `${label}: ${value} kg CO₂`;
              }
            }
          }
        }
      }
    });
  }

  function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }