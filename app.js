/* ==========================================================================
   Wanderlust Chronicles - Core Application Script (Leaflet Map Version)
   ========================================================================== */

// Mock Travel Memories Data with real-world Latitude & Longitude coordinates
const initialMemories = [
    {
        title: "Kyoto Cherry Blossoms",
        country: "Japan",
        date: "2025-07-12",
        lat: 35.0116,
        lng: 135.7681,
        image: "kyoto.png",
        story: "The beauty of the temples here is beyond words. As the sun set, the orange glow bathed the wooden pagodas in gold. We spent hours just sitting in the Zen garden, listening to the drip of the water basin. Time slows down in Kyoto. I never want to forget the smell of tatami and green tea.",
        notes: "We walked down the path lined with red lanterns, eating warm dango in the crisp evening air."
    },
    {
        title: "Paris Cafe Afternoons",
        country: "France",
        date: "2025-10-05",
        lat: 48.8566,
        lng: 2.3522,
        image: "paris.png",
        story: "Autumn in Paris is magical. The golden leaves cover the cobblestone streets like a soft carpet. We spent our mornings at a small sidewalk cafe near Saint-Germain, sipping dark espresso and sharing flaky croissants. The smell of fresh rain on asphalt mixed with warm pastry will always remind me of this place.",
        notes: "We sat under the red awning for hours, sketching the people passing by in the rain."
    },
    {
        title: "Alps Chalet Adventure",
        country: "Switzerland",
        date: "2026-02-18",
        lat: 46.6242,
        lng: 8.0414,
        image: "swiss.png",
        story: "The train ride up to Grindelwald was spectacular, winding through pine trees heavy with snow. Our chalet was warm, with a crackling fireplace and views of the Eiger north face. We spent the days hiking snowy trails, breathing in the purest mountain air. At night, we melted local cheese for fondue.",
        notes: "The fireplace crackled as snow fell outside. The absolute silence of the mountains is peaceful."
    }
];

// Active State
let memories = [...initialMemories];
let activeIndex = 0;

// Leaflet Map Objects
let map;
let markers = [];
let routeLine = null;
let tempMarker = null;

// DOM Elements
const memoryList = document.getElementById("memory-list");

const journalDate = document.getElementById("journal-date");
const journalTitle = document.getElementById("journal-title");
const journalCountry = document.getElementById("journal-country");
const journalStory = document.getElementById("journal-story");

const polaroidCard = document.getElementById("polaroid-card");
const polaroidImg = document.getElementById("polaroid-img");
const polaroidCaption = document.getElementById("polaroid-caption");
const polaroidNotes = document.getElementById("polaroid-notes");

const memoryForm = document.getElementById("memory-form");

// Format Date for Vintage Aesthetic (e.g. Oct 5, 2025)
function formatDate(dateStr) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', options);
}

// Render the Scrapbook details on the right page
function renderActiveJournal() {
    const active = memories[activeIndex];
    if (!active) return;

    // Reset card flip to front side when changing items
    polaroidCard.classList.remove("flipped");

    // Update Text Content
    journalDate.textContent = formatDate(active.date);
    journalTitle.textContent = active.title;
    journalCountry.textContent = active.country;
    journalStory.textContent = active.story;

    // Update Polaroid
    polaroidImg.src = active.image;
    polaroidImg.alt = active.title;
    polaroidCaption.textContent = `${active.title}, ${active.country}`;
    polaroidNotes.textContent = active.notes;
}

// Initialize Leaflet Map
function initMap() {
    // Start centered between Europe and Asia, disable default zoomControl
    map = L.map('travel-map', {
        center: [30, 70],
        zoom: 3,
        minZoom: 2,
        maxZoom: 15,
        zoomControl: false
    });

    // CartoDB Voyager tiles (clean, beautiful layout colored via sepia filter)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(map);

    // Wire Custom Zoom Buttons
    document.getElementById("zoom-in").addEventListener("click", () => map.zoomIn());
    document.getElementById("zoom-out").addEventListener("click", () => map.zoomOut());

    // Map click handler to drop temporary pin for adding new entries
    map.on('click', function(e) {
        const lat = parseFloat(e.latlng.lat.toFixed(4));
        const lng = parseFloat(e.latlng.lng.toFixed(4));

        // Update form coordinate inputs
        document.getElementById("map-x").value = lat;
        document.getElementById("map-y").value = lng;

        // Position temporary marker (using customized blue gemstone pushpin head)
        if (tempMarker) {
            tempMarker.setLatLng(e.latlng);
        } else {
            const tempIcon = L.divIcon({
                className: 'custom-vintage-pin active',
                html: `
                    <div class="vintage-pushpin">
                        <div class="pushpin-head" style="background: radial-gradient(circle at 6px 6px, #8dcbff 0%, #1c52a3 65%, #0d2859 100%); box-shadow: 0 0 12px rgba(28, 82, 163, 0.7), inset -2px -2px 4px rgba(0, 0, 0, 0.4), inset 2px 2px 4px rgba(255, 255, 255, 0.4);"></div>
                        <div class="pushpin-needle"></div>
                        <div class="pushpin-shadow"></div>
                        <div class="vintage-pin-label">New Pin</div>
                    </div>
                `,
                iconSize: [24, 36],
                iconAnchor: [12, 36]
            });
            tempMarker = L.marker(e.latlng, {
                icon: tempIcon,
                draggable: true
            }).addTo(map);

            tempMarker.on('drag', (ev) => {
                const pos = ev.target.getLatLng();
                document.getElementById("map-x").value = parseFloat(pos.lat.toFixed(4));
                document.getElementById("map-y").value = parseFloat(pos.lng.toFixed(4));
            });
        }
    });
}

// Redraw connecting route paths instantly in Leaflet
function redrawRoutePath() {
    if (routeLine) {
        map.removeLayer(routeLine);
    }

    const sortedMemories = [...memories].sort((a, b) => new Date(a.date) - new Date(b.date));
    const latlngs = sortedMemories.map(m => [m.lat, m.lng]);

    if (latlngs.length > 1) {
        routeLine = L.polyline(latlngs, {
            color: 'var(--color-accent)',
            dashArray: '8, 6',
            weight: 3,
            opacity: 0.8
        }).addTo(map);
    }
}

// Render Pins and Routes on the Leaflet Map
function renderMapAndRoutes() {
    // Clear old markers
    markers.forEach(m => map.removeLayer(m));
    markers = [];

    // Redraw connections
    redrawRoutePath();

    // Plot Markers
    memories.forEach((mem, index) => {
        const isSelfActive = index === activeIndex;

        // Create Custom CSS 3D Pushpin divIcon
        const icon = L.divIcon({
            className: `custom-vintage-pin ${isSelfActive ? 'active' : ''}`,
            html: `
                <div class="vintage-pushpin">
                    <div class="pushpin-head"></div>
                    <div class="pushpin-needle"></div>
                    <div class="pushpin-shadow"></div>
                    <div class="vintage-pin-label">${mem.title.split(' ')[0]}</div>
                </div>
            `,
            iconSize: [24, 36],
            iconAnchor: [12, 36]
        });

        // Add Marker
        const marker = L.marker([mem.lat, mem.lng], {
            icon: icon,
            draggable: true
        }).addTo(map);

        // Pan to selected pin on load
        if (isSelfActive && tempMarker === null) {
            map.panTo([mem.lat, mem.lng]);
        }

        // Marker Events
        marker.on('click', () => {
            selectMemory(index);
        });

        marker.on('dragstart', (e) => {
            e.target.getElement().classList.add('dragging');
        });

        marker.on('drag', (e) => {
            const latlng = e.target.getLatLng();
            memories[index].lat = parseFloat(latlng.lat.toFixed(4));
            memories[index].lng = parseFloat(latlng.lng.toFixed(4));

            // Sync coordinates form display if dragging the active one
            if (index === activeIndex) {
                document.getElementById("map-x").value = memories[index].lat;
                document.getElementById("map-y").value = memories[index].lng;
            }

            // Real-time tooltip coordinate tracker
            marker.bindTooltip(`Lat: ${memories[index].lat}<br>Lng: ${memories[index].lng}`, {
                permanent: true,
                direction: 'top',
                className: 'leaflet-drag-tooltip',
                offset: [0, -10]
            }).openTooltip();

            redrawRoutePath();
        });

        marker.on('dragend', (e) => {
            e.target.getElement().classList.remove('dragging');
            marker.unbindTooltip();
            selectMemory(index);
        });

        markers.push(marker);
    });
}

// Render the Bottom Index List
function renderMemoryList() {
    memoryList.innerHTML = "";
    memories.forEach((mem, index) => {
        const li = document.createElement("li");
        li.className = `memory-list-item ${index === activeIndex ? 'active' : ''}`;
        li.textContent = `${mem.title} (${mem.country})`;
        li.addEventListener("click", () => {
            selectMemory(index);
        });
        memoryList.appendChild(li);
    });
}

// Select a memory and update layout
function selectMemory(index) {
    activeIndex = index;
    renderActiveJournal();
    renderMapAndRoutes();
    renderMemoryList();
}

// Flip Polaroid on click
polaroidCard.addEventListener("click", () => {
    polaroidCard.classList.toggle("flipped");
});

// Handle Form Submission (Add Memory)
memoryForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const title = document.getElementById("trip-title").value;
    const date = document.getElementById("trip-date").value;
    const lat = parseFloat(document.getElementById("map-x").value);
    const lng = parseFloat(document.getElementById("map-y").value);
    const imageOption = document.getElementById("trip-image").value;
    const story = document.getElementById("trip-story").value;

    // Map choice to local watercolor file
    let imageFile = "kyoto.png";
    if (imageOption === "paris") imageFile = "paris.png";
    if (imageOption === "swiss") imageFile = "swiss.png";

    // Simple country deduction or default
    let country = "My Travels";
    if (title.toLowerCase().includes("kyoto") || title.toLowerCase().includes("japan")) country = "Japan";
    else if (title.toLowerCase().includes("paris") || title.toLowerCase().includes("france")) country = "France";
    else if (title.toLowerCase().includes("swiss") || title.toLowerCase().includes("alps")) country = "Switzerland";
    else if (title.toLowerCase().includes("bali") || title.toLowerCase().includes("indonesia")) country = "Indonesia";

    // Build handwritten card notes summary
    const notesSummary = story.length > 90 ? story.substring(0, 90) + "..." : story;

    const newMemory = {
        title,
        country,
        date,
        lat,
        lng,
        image: imageFile,
        story,
        notes: notesSummary
    };

    memories.push(newMemory);
    activeIndex = memories.length - 1;

    // Clean up temporary click marker
    if (tempMarker) {
        map.removeLayer(tempMarker);
        tempMarker = null;
    }

    memoryForm.reset();

    renderActiveJournal();
    renderMapAndRoutes();
    renderMemoryList();
    
    // Pan to newly added memory
    map.flyTo([lat, lng], 5);
});

// Initial Setup
initMap();
selectMemory(0);
