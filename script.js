// Initialize map centered on Elko County, Nevada
// Add OpenTopoMap and USGS Topo as basemaps (default CRS)
var openTopo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
    maxZoom: 17,
    attribution: 'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)'
});
var usgsTopo = L.tileLayer('https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 20,
    attribution: 'Map courtesy USGS National Map'
});

// Update initial view to show all of Elko County
// Approximate bounds for Elko County, NV
var fitBoundsSW = [40.4406, -116.4366]; // Southwest corner
var fitBoundsNE = [41.9836, -114.0415]; // Northeast corner
var fitBoundsObj = L.latLngBounds(fitBoundsSW, fitBoundsNE);
var map = L.map('map', {
    zoomControl: false,
    maxZoom: 20,
    minZoom: 1,
    layers: [usgsTopo] // Set USGS Topo as the default base layer
}).fitBounds(fitBoundsObj);

// Add both basemaps to layer control
var baseMaps = {
    "USGS Topo": usgsTopo,
    "OpenTopoMap": openTopo
};
L.control.layers(baseMaps).addTo(map);

// Litter data storage
let litterData = [];

// Store a reference to the temporary pin
let tempPin = null;

// Show litter form on map click instead of prompt
map.on('click', function(e) {
    const { lat, lng } = e.latlng;
    // Remove previous temp pin if it exists
    if (tempPin) {
        map.removeLayer(tempPin);
    }
    // Add a temporary pin at the clicked location
    tempPin = L.marker([lat, lng], {icon: L.icon({iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png', iconSize: [25, 41], iconAnchor: [12, 41]})}).addTo(map);
    document.getElementById('litter-form').style.display = 'block';
    document.getElementById('lat-input').value = lat.toFixed(6);
    document.getElementById('lng-input').value = lng.toFixed(6);
    // Optionally scroll to form
    document.getElementById('litter-form').scrollIntoView({behavior: 'smooth'});
});

// Handle litter form submission
const litterForm = document.getElementById('litter-form');
litterForm.addEventListener('submit', function(event) {
    event.preventDefault();
    const lat = parseFloat(document.getElementById('lat-input').value);
    const lng = parseFloat(document.getElementById('lng-input').value);
    const type = document.getElementById('type-input').value;
    const quantity = document.getElementById('quantity-input').value;
    const notes = document.getElementById('notes-input').value;
    const visualsInput = document.getElementById('visuals-input');
    let visualsData = null;
    if (visualsInput.files && visualsInput.files[0]) {
        const file = visualsInput.files[0];
        visualsData = URL.createObjectURL(file); // For preview or download
        // Optionally, you could read as base64 for storage
    }
    if (type && quantity) {
        addLitterPoint(lat, lng, type, quantity, notes, visualsData);
        litterForm.reset();
        litterForm.style.display = 'none';
        if (tempPin) {
            map.removeLayer(tempPin);
            tempPin = null;
        }
    }
});
// Cancel button hides the form
const cancelBtn = document.getElementById('cancel-form');
cancelBtn.addEventListener('click', function() {
    litterForm.reset();
    litterForm.style.display = 'none';
    if (tempPin) {
        map.removeLayer(tempPin);
        tempPin = null;
    }
});

// Add marker on map click
map.on('click', function(e) {
    const { lat, lng } = e.latlng;
    // Remove previous temp pin if it exists
    if (tempPin) {
        map.removeLayer(tempPin);
    }
    // Add a temporary pin at the clicked location
    tempPin = L.marker([lat, lng], {icon: L.icon({iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png', iconSize: [25, 41], iconAnchor: [12, 41]})}).addTo(map);
    document.getElementById('litter-form').style.display = 'block';
    document.getElementById('lat-input').value = lat.toFixed(6);
    document.getElementById('lng-input').value = lng.toFixed(6);
    // Optionally scroll to form
    document.getElementById('litter-form').scrollIntoView({behavior: 'smooth'});
});

// Add litter point to map and data array
function addLitterPoint(lat, lng, type, quantity, notes, visuals) {
    const marker = L.circleMarker([lat, lng], {
        radius: 6,
        fillColor: '#ff0000',
        color: '#000',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.7
    }).addTo(map);

    const entry = { lat, lng, type, quantity, notes, visuals, timestamp: new Date().toISOString() };
    litterData.push(entry);

    let popupContent = `<b>${type}</b><br>Qty: ${quantity}<br>${notes || ''}`;
    if (visuals) {
        popupContent += `<br><img src="${visuals}" alt="Visual" style="max-width:100px;max-height:100px;">`;
    }
    marker.bindPopup(popupContent);
}

// Export data to CSV format (for Excel)
function exportToCSV() {
    if (litterData.length === 0) {
        alert('No data to export');
        return;
    }

    let csv = 'Latitude,Longitude,Type,Quantity,Notes,Timestamp\n';
    litterData.forEach(entry => {
        csv += `${entry.lat},${entry.lng},"${entry.type}","${entry.quantity}","${entry.notes || ''}",${entry.timestamp}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'elko_litter_data.csv';
    a.click();
}

// Export data to Excel format (for direct download)
function exportToExcel() {
    if (litterData.length === 0) {
        alert('No data to export');
        return;
    }
    // Prepare worksheet data
    const wsData = [
        ['Latitude', 'Longitude', 'Type', 'Quantity', 'Notes', 'Timestamp'],
        ...litterData.map(entry => [
            entry.lat,
            entry.lng,
            entry.type,
            entry.quantity,
            entry.notes || '',
            entry.timestamp
        ])
    ];
    // Create worksheet and workbook
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'LitterData');
    // Export to file
    XLSX.writeFile(wb, 'elko_litter_data.xlsx');
}

// Log current data
function viewData() {
    console.table(litterData);
}

// Change export button text to 'Send'
document.addEventListener('DOMContentLoaded', function() {
    var btn = document.getElementById('export-excel-btn');
    if (btn) {
        btn.textContent = 'Send';
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            exportToExcel();
        });
    }
});

// Connect Send button to litter report submission
const sendBtn = document.getElementById('export-excel-btn');
sendBtn.addEventListener('click', function(e) {
    e.preventDefault();
    // If the form is visible and has required values, submit it
    if (litterForm.style.display === 'block') {
        litterForm.requestSubmit();
    } else {
        // Otherwise, just export the data as before
        exportToExcel();
    }
});

// Add Elko County boundary outline
fetch('elko_county_boundary.geojson')
    .then(response => response.json())
    .then(data => {
        L.geoJSON(data, {
            style: {
                color: '#0033cc',
                weight: 3,
                fill: false
            }
        }).addTo(map);
    });