/* ==========================================================================
   Wanderlust Chronicles - Core Application Script
   ========================================================================== */

// Mock Travel Memories Data
const initialMemories = [
    {
        title: "Kyoto Cherry Blossoms",
        country: "Japan",
        date: "2025-07-12",
        x: 620,
        y: 200,
        image: "kyoto.png",
        story: "The beauty of the temples here is beyond words. As the sun set, the orange glow bathed the wooden pagodas in gold. We spent hours just sitting in the Zen garden, listening to the drip of the water basin. Time slows down in Kyoto. I never want to forget the smell of tatami and green tea.",
        notes: "We walked down the path lined with red lanterns, eating warm dango in the crisp evening air."
    },
    {
        title: "Paris Cafe Afternoons",
        country: "France",
        date: "2025-10-05",
        x: 395,
        y: 130,
        image: "paris.png",
        story: "Autumn in Paris is magical. The golden leaves cover the cobblestone streets like a soft carpet. We spent our mornings at a small sidewalk cafe near Saint-Germain, sipping dark espresso and sharing flaky croissants. The smell of fresh rain on asphalt mixed with warm pastry will always remind me of this place.",
        notes: "We sat under the red awning for hours, sketching the people passing by in the rain."
    },
    {
        title: "Alps Chalet Adventure",
        country: "Switzerland",
        date: "2026-02-18",
        x: 415,
        y: 110,
        image: "swiss.png",
        story: "The train ride up to Grindelwald was spectacular, winding through pine trees heavy with snow. Our chalet was warm, with a crackling fireplace and views of the Eiger north face. We spent the days hiking snowy trails, breathing in the purest mountain air. At night, we melted local cheese for fondue.",
        notes: "The fireplace crackled as snow fell outside. The absolute silence of the mountains is peaceful."
    }
];

// Active State
let memories = [...initialMemories];
let activeIndex = 0;

// DOM Elements
const mapPinsContainer = document.getElementById("map-pins");
const routePath = document.getElementById("route-path");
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

// Drag and Drop State
let draggingIndex = null;
const svgMap = document.getElementById("travel-map");
const mapTooltip = document.getElementById("map-tooltip");

// Helper: Translate screen mouse/touch coordinates to SVG coordinates
function getSVGCoords(e) {
    const rect = svgMap.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    // Scale coordinate to SVG viewBox (800 x 500)
    const x = ((clientX - rect.left) / rect.width) * 800;
    const y = ((clientY - rect.top) / rect.height) * 500;
    
    // Clamp to map boundaries
    return {
        x: Math.min(Math.max(Math.round(x), 10), 790),
        y: Math.min(Math.max(Math.round(y), 10), 490)
    };
}

// Helper: Tooltip display during dragging
function showTooltip(x, y) {
    mapTooltip.setAttribute("display", "block");
    mapTooltip.innerHTML = `
        <rect class="map-tooltip-rect" x="${x - 45}" y="${y - 40}" width="90" height="22" rx="4" />
        <text class="map-tooltip-text" x="${x}" y="${y - 25}" text-anchor="middle">X: ${x}, Y: ${y}</text>
    `;
}

function hideTooltip() {
    mapTooltip.setAttribute("display", "none");
}

// Redraw connecting route paths instantly
function redrawRoutePath() {
    const sortedMemories = [...memories].sort((a, b) => new Date(a.date) - new Date(b.date));
    if (sortedMemories.length > 1) {
        let pathD = "";
        sortedMemories.forEach((mem, index) => {
            if (index === 0) {
                pathD += `M ${mem.x} ${mem.y}`;
            } else {
                const prev = sortedMemories[index - 1];
                const midX = (prev.x + mem.x) / 2;
                const midY = (prev.y + mem.y) / 2 - 20; // curve offset
                pathD += ` Q ${midX} ${midY}, ${mem.x} ${mem.y}`;
            }
        });
        routePath.setAttribute("d", pathD);
    } else {
        routePath.setAttribute("d", "");
    }
}

// Generate Pins and Routes on the SVG Map
function renderMapAndRoutes() {
    // 1. Clear old pins
    mapPinsContainer.innerHTML = "";

    // 2. Draw connections (Dashed path)
    redrawRoutePath();

    // 3. Draw Pins
    memories.forEach((mem, index) => {
        const isSelfActive = index === activeIndex;

        // Group element for pin + label
        const pinGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
        pinGroup.setAttribute("class", `map-pin ${isSelfActive ? 'active' : ''}`);
        pinGroup.setAttribute("transform", `translate(${mem.x}, ${mem.y})`);

        // Decorative outer pulse (rendered behind pin)
        if (isSelfActive) {
            const pulse = document.createElementNS("http://www.w3.org/2000/svg", "circle");
            pulse.setAttribute("r", "12");
            pulse.setAttribute("fill", "var(--color-olive)");
            pulse.setAttribute("opacity", "0.25");
            pulse.innerHTML = `<animate attributeName="r" values="8;18;8" dur="2s" repeatCount="indefinite"/>`;
            pinGroup.appendChild(pulse);
        }

        // Inner solid circle
        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("class", "pin-circle");
        circle.setAttribute("r", isSelfActive ? "8" : "6");
        pinGroup.appendChild(circle);

        // Label above pin
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("class", "pin-label");
        text.setAttribute("y", "-12");
        text.setAttribute("text-anchor", "middle");
        text.textContent = mem.title.split(' ')[0]; // Use first word for brevity
        pinGroup.appendChild(text);

        // --- Drag Events ---
        const startDrag = (e) => {
            e.preventDefault();
            e.stopPropagation();
            draggingIndex = index;
            pinGroup.classList.add("dragging");
            selectMemory(index);

            window.addEventListener("mousemove", dragMove);
            window.addEventListener("touchmove", dragMove, { passive: false });
            window.addEventListener("mouseup", dragEnd);
            window.addEventListener("touchend", dragEnd);

            showTooltip(mem.x, mem.y);
        };

        pinGroup.addEventListener("mousedown", startDrag);
        pinGroup.addEventListener("touchstart", startDrag);

        // Click Event (if not dragged much)
        pinGroup.addEventListener("click", (e) => {
            if (e.defaultPrevented) return;
            selectMemory(index);
        });

        mapPinsContainer.appendChild(pinGroup);
    });
}

// Real-time dragging handler
function dragMove(e) {
    if (draggingIndex === null) return;
    
    // Prevent scrolling on mobile during drag
    if (e.cancelable) e.preventDefault();

    const coords = getSVGCoords(e);
    memories[draggingIndex].x = coords.x;
    memories[draggingIndex].y = coords.y;

    // Update active memory coordinates form display
    document.getElementById("map-x").value = coords.x;
    document.getElementById("map-y").value = coords.y;

    // Move SVG element instantly
    const activePinGroup = mapPinsContainer.children[draggingIndex];
    if (activePinGroup) {
        activePinGroup.setAttribute("transform", `translate(${coords.x}, ${coords.y})`);
    }

    // Refresh route lines and tooltip
    redrawRoutePath();
    showTooltip(coords.x, coords.y);
}

// Drag end handler
function dragEnd() {
    if (draggingIndex === null) return;

    const activePinGroup = mapPinsContainer.children[draggingIndex];
    if (activePinGroup) {
        activePinGroup.classList.remove("dragging");
    }

    draggingIndex = null;
    hideTooltip();

    // Remove global listeners
    window.removeEventListener("mousemove", dragMove);
    window.removeEventListener("touchmove", dragMove);
    window.removeEventListener("mouseup", dragEnd);
    window.removeEventListener("touchend", dragEnd);

    // Full render cleanup
    renderMapAndRoutes();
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
    const x = parseInt(document.getElementById("map-x").value, 10);
    const y = parseInt(document.getElementById("map-y").value, 10);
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
        x,
        y,
        image: imageFile,
        story,
        notes: notesSummary
    };

    memories.push(newMemory);
    activeIndex = memories.length - 1;

    memoryForm.reset();

    renderActiveJournal();
    renderMapAndRoutes();
    renderMemoryList();
});

// Initial Setup
selectMemory(0);
