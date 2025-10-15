// --- Element Selectors ---
const registerForm = document.getElementById('registerForm');
const loginForm = document.getElementById('loginForm');
const uploadForm = document.getElementById('uploadForm');
const authSection = document.getElementById('authSection');
const eventManagementSection = document.getElementById('eventManagementSection'); // Main section after login
const mainNav = document.getElementById('mainNav'); // New navigation container

// Event display sections
const allEventsView = document.getElementById('allEventsView');
const myEventsView = document.getElementById('myEventsView');

// Navigation buttons
const viewAllEventsBtn = document.getElementById('viewAllEventsBtn');
const myHostedEventsBtn = document.getElementById('myHostedEventsBtn');

// --- Helper Functions ---
function getUserId() {
  return localStorage.getItem('userId');
}

// --- UI Logic ---

// Show/hide sections based on login state
function updateUI() {
  if (getUserId()) {
    authSection.style.display = 'none';
    eventManagementSection.style.display = 'grid'; // Use grid for this section
    mainNav.style.display = 'flex'; // Show navigation buttons
    loadAllEvents();
    loadMyEvents();
    // Default to showing 'All Events' after login
    switchEventView('all');
  } else {
    authSection.style.display = 'flex'; // Use flex for auth forms
    eventManagementSection.style.display = 'none';
    mainNav.style.display = 'none'; // Hide navigation buttons
  }
}

// Function to switch between 'All Events' and 'My Events' views
function switchEventView(view) {
    // Deactivate all nav buttons and hide all event views
    document.querySelectorAll('.nav-button').forEach(btn => btn.classList.remove('active'));
    allEventsView.classList.remove('active');
    myEventsView.classList.remove('active');

    if (view === 'all') {
        viewAllEventsBtn.classList.add('active');
        allEventsView.classList.add('active');
    } else if (view === 'my') {
        myHostedEventsBtn.classList.add('active');
        myEventsView.classList.add('active');
    }
}

// Add event listeners for navigation buttons
viewAllEventsBtn.addEventListener('click', () => switchEventView('all'));
myHostedEventsBtn.addEventListener('click', () => switchEventView('my'));


// --- API and Event Logic ---

// Register
registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const formData = new FormData(registerForm);

  const res = await fetch('http://51.21.224.100:3000/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: formData.get('email'),
      password: formData.get('password')
    })
  });

  const data = await res.json();
  if (res.ok) {
    alert('Registered successfully!');
    localStorage.setItem('userId', data.userId);
    updateUI();
  } else {
    alert(data.error || 'Registration failed');
  }
});

// Login
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const formData = new FormData(loginForm);

  const res = await fetch('http://51.21.224.100:3000/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: formData.get('email'),
      password: formData.get('password')
    })
  });

  const data = await res.json();
  if (res.ok) {
    localStorage.setItem('userId', data.userId);
    updateUI();
  } else {
    alert(data.error || 'Login failed');
  }
});

// Upload Event
uploadForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const userId = getUserId();
  if (!userId) {
      alert('Please log in to host an event.');
      return;
  }

  const formData = new FormData(uploadForm);
  formData.append('userId', userId);

  const res = await fetch('http://51.21.224.100:3000/upload', {
    method: 'POST',
    body: formData
  });

  const data = await res.json();
  if (res.ok) {
    alert('Event added successfully!');
    uploadForm.reset();
    loadAllEvents();
    loadMyEvents();
    switchEventView('my'); // Switch to 'My Events' after adding
  } else {
    alert(data.error || 'Upload failed');
  }
});

// Function to create a single event card element
function createEventCard(event, isOwner = false) {
  const container = document.createElement('div');
  container.classList.add('event-card');

  const img = document.createElement('img');
  img.src = `http://51.21.224.100:3000/uploads/${event.filename}`;
  img.alt = event.title;
  container.appendChild(img);

  const contentDiv = document.createElement('div');
  contentDiv.classList.add('event-card-content');

  const metaDiv = document.createElement('div');
  metaDiv.classList.add('event-meta');

  const clubNameSpan = document.createElement('span');
  clubNameSpan.textContent = event.clubName || 'N/A';

  const eventDateSpan = document.createElement('span');
  const date = event.eventDate ? new Date(event.eventDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Date TBD';
  eventDateSpan.textContent = `${date}`;

  metaDiv.appendChild(clubNameSpan);
  metaDiv.appendChild(eventDateSpan);
  contentDiv.appendChild(metaDiv);

  const title = document.createElement('h3');
  title.textContent = event.title;
  contentDiv.appendChild(title);

  const desc = document.createElement('p');
  desc.textContent = event.description;
  contentDiv.appendChild(desc);

  // Add delete button only for the user's own events
  if (isOwner) {
    const deleteBtn = document.createElement('button');
    deleteBtn.classList.add('delete-btn');
    deleteBtn.textContent = 'Delete Event';
    deleteBtn.onclick = async () => {
      if (confirm('Are you sure you want to delete this event?')) {
        await fetch(`http://51.21.224.100:3000/photos/${event.id}`, {
          method: 'DELETE'
        });
        loadAllEvents();
        loadMyEvents();
      }
    };
    contentDiv.appendChild(deleteBtn);
  }
  
  container.appendChild(contentDiv);
  return container;
}


// Load user’s hosted events into the 'My Events' tab
async function loadMyEvents() {
  const userId = getUserId();
  if (!userId) {
      myEventsView.innerHTML = '<p class="no-events-message">Please log in to see your hosted events.</p>';
      return;
  }

  myEventsView.innerHTML = '<p class="no-events-message">Loading your events...</p>';
  try {
    const res = await fetch(`http://51.21.224.100:3000/my-photos/${userId}`);
    const events = await res.json();
    myEventsView.innerHTML = ''; // Clear loading message

    if (events.length === 0) {
        myEventsView.innerHTML = '<p class="no-events-message">You haven\'t hosted any events yet. Host one above!</p>';
    } else {
        events.forEach(event => {
          const card = createEventCard(event, true); // true indicates owner
          myEventsView.appendChild(card);
        });
    }
  } catch (error) {
    console.error('Error loading my events:', error);
    myEventsView.innerHTML = '<p class="no-events-message">Failed to load your events. Please try again later.</p>';
  }
}

// Load all events into the 'All Events' tab
async function loadAllEvents() {
  allEventsView.innerHTML = '<p class="no-events-message">Loading all events...</p>';
  try {
    const res = await fetch('http://51.21.224.100:3000/photos');
    const events = await res.json();
    allEventsView.innerHTML = ''; // Clear loading message

    if (events.length === 0) {
        allEventsView.innerHTML = '<p class="no-events-message">No upcoming events right now. Be the first to host one!</p>';
    } else {
        const currentUserId = getUserId();
        events.forEach(event => {
          // Check if the current user is the owner of the event
          const isOwner = event.userId == currentUserId;
          const card = createEventCard(event, isOwner);
          allEventsView.appendChild(card);
        });
    }
  } catch (error) {
    console.error('Error loading all events:', error);
    allEventsView.innerHTML = '<p class="no-events-message">Failed to load events. Please try again later.</p>';
  }
}

// Logout
function logout() {
  localStorage.removeItem('userId');
  updateUI();
}

// Initial call to set the correct view on page load
updateUI();