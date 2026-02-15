const API_URL = 'https://webtech.labs.vu.nl/api26/9c0e87f2';



document.addEventListener('DOMContentLoaded', function() {
    console.log('Movie Album script loaded');
    
    loadMoviesFromAPI();

    const addMovieBtn = document.getElementById('openModalBtn');
    if (addMovieBtn) {
        addMovieBtn.addEventListener('click', showAddMovieModal);
    }
    
    const resetBtn = document.getElementById('resetDatabaseBtn');
    if (resetBtn) {
        resetBtn.addEventListener('click', function() {
            if (confirm('Are you sure you want to reset the database?')) {
                resetDatabase();
            }
        });
    }
    
    const updateBtn = document.getElementById('updateMovieBtn');
    if (updateBtn) {
        updateBtn.addEventListener('click', function() {
            const movieId = prompt('Enter movie ID to update:');
            if (movieId) {
                showUpdateMovieModal(movieId);
            }
        });
    }
});

// Using SweetAlert2 library for the fire function for the modal and validate message
async function showAddMovieModal() {
    try {
        //movieData is an object returned by a SweetAlert function containing the form data
        const { value: movieData } = await Swal.fire({
            title: 'Add New Movie',
            html: `
                <input type="url" id="poster" class="swal2-input" placeholder="Poster URL" required>
                <input type="text" id="name" class="swal2-input" placeholder="Movie Name" required>
                <input type="number" id="year" class="swal2-input" placeholder="Year (1900-2025)" min="1900" max="2025" required>
                <input type="text" id="genre" class="swal2-input" placeholder="Genre" required>
                <textarea id="description" class="swal2-textarea" placeholder="Description" rows="3" required></textarea>
            `,
            //Premade SweetAlert buttons for the modal
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'Add Movie',
            cancelButtonText: 'Cancel',
            showLoaderOnConfirm: true,
            //SweetAlert function that makes sure all the validation checks are true before closing the modal
            preConfirm: () => {
                const poster = document.getElementById('poster').value;
                const name = document.getElementById('name').value;
                const year = document.getElementById('year').value;
                const genre = document.getElementById('genre').value;
                const description = document.getElementById('description').value;
                
                if (!poster || !isValidUrl(poster)) {
                    Swal.showValidationMessage('Please enter a valid poster URL');
                    return false;
                }
                
                if (!name.trim()) {
                    Swal.showValidationMessage('Please enter a movie name');
                    return false;
                }
                
                if (!year || year < 1900 || year > 2025) {
                    Swal.showValidationMessage('Please enter a valid year (1900-2025)');
                    return false;
                }
                
                if (!genre.trim()) {
                    Swal.showValidationMessage('Please enter a genre');
                    return false;
                }
                
                if (!description.trim()) {
                    Swal.showValidationMessage('Please enter a description');
                    return false;
                }
                
                return {
                    poster: poster.trim(),
                    name: name.trim(),
                    year: parseInt(year),
                    genre: genre.trim(),
                    description: description.trim()
                };
            }
        });
        
        if (movieData) {
            console.log('Submitting movie:', movieData);
            await submitToAPI(movieData);
            await loadMoviesFromAPI(); 
            Swal.fire('Success!', `"${movieData.name}" added successfully!`, 'success');
        }
        
    } catch (error) {
        console.error('Error:', error);
        Swal.fire('Error', 'Something went wrong', 'error');
    }
}


async function submitToAPI(movieData) {
    console.log('Submitting to API:', movieData);
    
    const params = new URLSearchParams();
    params.append('poster', movieData.poster);
    params.append('name', movieData.name);
    params.append('year', movieData.year);
    params.append('genre', movieData.genre);
    params.append('description', movieData.description);
    
    console.log('Params to send:', params.toString());
    
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: params
        });
        
        console.log('Response status:', response.status);
        const responseText = await response.text();
        console.log('Response:', responseText);
        
        if (!response.ok) {
            throw new Error(`API Error: ${response.status} - ${responseText}`);
        }
        
        return true;
        
    } catch (error) {
        console.error('Submission failed:', error);
        Swal.fire('Submission Failed', error.message, 'error');
        return false;
    }
}

async function loadMoviesFromAPI() {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        //Getting access to all our movies from the API
        const movies = await response.json();
        console.log('Loaded movies:', movies);
        
        const tbody = document.querySelector('#tableAlbum tbody');
        const filterRow = document.getElementById('filter-row');
        const addMovieRow = document.getElementById('add-movie-row');
        
        if (!tbody || !filterRow || !addMovieRow) return;
        
        const rows = Array.from(tbody.querySelectorAll('tr'));
        rows.forEach(row => {
            if (row.id !== 'filter-row' && row.id !== 'add-movie-row') {
                tbody.removeChild(row);
            }
        });
        
        // Populate table with movies (insert them between filter row and add-movie row)
        movies.forEach(movie => {
            const row = document.createElement('tr');
            row.dataset.year = movie.year;
            row.innerHTML = `
                <td>
                    <div class="poster-container">
                        <figure>
                            <img src="${movie.poster}" alt="${movie.name} movie poster" class="image">
                            <figcaption><em>${movie.rating || 'N/A'}</em></figcaption>
                        </figure>
                    </div>
                </td>
                <td>${movie.name}</td>
                <td>${movie.year}</td>
                <td>
                    <ul class="genreList">
                        ${Array.isArray(movie.genre) 
                            ? movie.genre.map(g => `<li>${g}</li>`).join('')
                            : `<li>${movie.genre}</li>`
                        }
                    </ul>
                </td>
                <td><p>${movie.description}</p></td>
            `;
            tbody.insertBefore(row, addMovieRow);
        });
        
        createYearFilterButtons(movies);
        
        updateRatingsSection(movies);
        updateNavigationSection(movies);
        
    } catch (error) {
        console.error('Error loading movies:', error);
    }
}

/* 
For the filtering section we used Deepseek to give us a rough idea on how we would go about
implementing a filtering system for the movies based on the year they were published
then we implemented the code in our project according to our layout
*/
function extractUniqueYears(movies) {
    const years = movies.map(movie => movie.year);
    const uniqueYears = [...new Set(years)].sort((a, b) => b - a); // Sort descending
    return uniqueYears;
}


function createYearFilterButtons(movies) {
    const filterContainer = document.getElementById('yearFilterButtons');
    if (!filterContainer) return;
    
    filterContainer.innerHTML = '';
    
    const uniqueYears = extractUniqueYears(movies);
    
    const allButton = document.createElement('button');
    allButton.textContent = 'All Movies';
    allButton.className = 'year-btn all active';
    allButton.dataset.year = 'all';
    allButton.addEventListener('click', () => filterMoviesByYear('all'));
    filterContainer.appendChild(allButton);
    
    uniqueYears.forEach(year => {
        const button = document.createElement('button');
        button.textContent = year;
        button.className = 'year-btn';
        button.dataset.year = year;
        button.addEventListener('click', () => filterMoviesByYear(year));
        filterContainer.appendChild(button);
    });
}

function filterMoviesByYear(year) {
    const allMovieRows = document.querySelectorAll('#tableAlbum tbody tr');
    const yearButtons = document.querySelectorAll('.year-btn');
    
    console.log(`Filtering by year: ${year}`);
    
    yearButtons.forEach(btn => {
        if (btn.dataset.year === year.toString()) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    allMovieRows.forEach(row => {
        if (row.id === 'filter-row' || row.id === 'add-movie-row') return;
        
        if (year === 'all') {
            row.style.display = '';
        } else {
            const movieYear = parseInt(row.dataset.year);
            if (movieYear === parseInt(year)) {
                row.style.display = '';
            } else {
                row.style.display = 'none';
            }
        }
    });
}

function updateRatingsSection(movies) {
    const dl = document.getElementById('descriptionElements');
    if (!dl) return;
    
    dl.innerHTML = '';
    
    movies.forEach(movie => {
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        
        dt.textContent = movie.name;
        dd.textContent = movie.rating || 'N/A';
        
        dl.appendChild(dt);
        dl.appendChild(dd);
    });
}

function updateNavigationSection(movies) {
    const ol = document.getElementById('navigationElements');
    if (!ol) return;
    
    ol.innerHTML = '';
    
    movies.forEach(movie => {
        const li = document.createElement('li');
        const searchQuery = encodeURIComponent(movie.name);
        li.innerHTML = `<a href="https://en.wikipedia.org/w/index.php?search=${searchQuery}" target="_blank" rel="noopener noreferrer"><em>${movie.name}</em></a>`;
        ol.appendChild(li);
    });
}

// Using SweetAlert2 library for the fire function for the modal
async function resetDatabase() {
    try {
        const response = await fetch(`${API_URL}/reset`, {
            method: 'GET'
        });
        
        if (response.ok) {
            await loadMoviesFromAPI();
            Swal.fire('Success!', 'Database reset successfully', 'success');
        } else {
            Swal.fire('Error', 'Failed to reset database', 'error');
        }
    } catch (error) {
        console.error('Reset error:', error);
        Swal.fire('Error', error.message, 'error');
    }
}

// Using SweetAlert2 library for the fire function for the modal
async function showUpdateMovieModal(movieId) {
    try {
        const response = await fetch(`${API_URL}/item/${movieId}`);
        if (!response.ok) {
            Swal.fire('Error', 'Movie not found', 'error');
            return;
        }
        
        const currentMovie = await response.json();
        
        //updateData is an object returned by a SweetAlert function containing the updated form data
        const { value: updateData } = await Swal.fire({
            title: `Update Movie ID: ${movieId}`,
            html: `
                <input type="url" id="update-poster" class="swal2-input" placeholder="Poster URL" value="${currentMovie.poster || ''}" required>
                <input type="text" id="update-name" class="swal2-input" placeholder="Movie Name" value="${currentMovie.name || ''}" required>
                <input type="number" id="update-year" class="swal2-input" placeholder="Year" value="${currentMovie.year || ''}" min="1900" max="2025" required>
                <input type="text" id="update-genre" class="swal2-input" placeholder="Genre" value="${currentMovie.genre || ''}" required>
                <textarea id="update-description" class="swal2-textarea" placeholder="Description" rows="3" required>${currentMovie.description || ''}</textarea>
            `,
            //Premade SweetAlert buttons for the modal
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'Update',
            cancelButtonText: 'Cancel',
            showLoaderOnConfirm: true,
            //SweetAlert function that makes sure all the validation checks are true before closing the modal
            preConfirm: () => {
                const poster = document.getElementById('update-poster').value;
                const name = document.getElementById('update-name').value;
                const year = document.getElementById('update-year').value;
                const genre = document.getElementById('update-genre').value;
                const description = document.getElementById('update-description').value;
                
                if (!poster || !isValidUrl(poster)) {
                    Swal.showValidationMessage('Please enter a valid poster URL');
                    return false;
                }
                
                if (!name.trim()) {
                    Swal.showValidationMessage('Please enter a movie name');
                    return false;
                }
                
                if (!year || year < 1900 || year > 2025) {
                    Swal.showValidationMessage('Please enter a valid year (1900-2025)');
                    return false;
                }
                
                if (!genre.trim()) {
                    Swal.showValidationMessage('Please enter a genre');
                    return false;
                }
                
                if (!description.trim()) {
                    Swal.showValidationMessage('Please enter a description');
                    return false;
                }
                
                return {
                    poster: poster.trim(),
                    name: name.trim(),
                    year: parseInt(year),
                    genre: genre.trim(),
                    description: description.trim()
                };
            }
        });
        
        if (updateData) {
            await updateMovieInAPI(movieId, updateData);
            await loadMoviesFromAPI();
            Swal.fire('Success!', 'Movie updated successfully', 'success');
        }
        
    } catch (error) {
        console.error('Update error:', error);
        Swal.fire('Error', 'Something went wrong', 'error');
    }
}

async function updateMovieInAPI(movieId, movieData) {
    const params = new URLSearchParams();
    params.append('poster', movieData.poster);
    params.append('name', movieData.name);
    params.append('year', movieData.year);
    params.append('genre', movieData.genre);
    params.append('description', movieData.description);
    
    const response = await fetch(`${API_URL}/item/${movieId}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: params
    });
    
    if (!response.ok) {
        throw new Error(`Update failed: ${response.status}`);
    }
}

function isValidUrl(string) {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
}