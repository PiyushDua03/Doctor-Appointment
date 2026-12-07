import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../../services/api';
import { DoctorCard } from '../../components/doctors/DoctorCard';
import {
  Search,
  Filter,
  Grid,
  Map as MapIcon,
  RotateCcw,
  Star,
  DollarSign,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Building2,
} from 'lucide-react';

const SPECIALTIES = [
  'All Specialties',
  'Cardiology',
  'Dermatology',
  'Pediatrics',
  'Neurology',
  'Orthopedics',
  'General Medicine',
  'Dentistry',
  'Ophthalmology',
  'Gynecology',
  'Psychiatry',
];

export const DoctorsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalDoctors, setTotalDoctors] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'map'

  // Filters
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get('search') || '');
  const [specialty, setSpecialty] = useState(searchParams.get('specialty') || 'All Specialties');
  const [city, setCity] = useState(searchParams.get('city') || 'All Cities');
  const [minRating, setMinRating] = useState('');
  const [experience, setExperience] = useState('');
  const [maxFee, setMaxFee] = useState(10000);
  const [sortBy, setSortBy] = useState('rating');

  const mapRef = useRef(null);
  const leafletInstance = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    loadDoctors();
  }, [currentPage, debouncedSearch, specialty, city, minRating, experience, maxFee, sortBy]);

  const loadDoctors = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page: currentPage,
        limit: 12,
        sortBy,
      });

      if (debouncedSearch.trim()) queryParams.set('search', debouncedSearch.trim());
      if (specialty && specialty !== 'All Specialties') queryParams.set('specialty', specialty);
      if (city && city !== 'All Cities') queryParams.set('city', city);
      if (minRating) queryParams.set('minRating', minRating);
      if (maxFee < 10000) queryParams.set('maxFee', maxFee);

      const data = await apiFetch(`/doctors?${queryParams.toString()}`);
      let fetchedDoctors = data.doctors || [];
      if (experience) {
        const minExp = Number(experience);
        fetchedDoctors = fetchedDoctors.filter((d) => (d.experience || 0) >= minExp);
      }
      setDoctors(fetchedDoctors);
      setTotalDoctors(experience ? fetchedDoctors.length : (data.total || 0));
      setTotalPages(data.pages || 1);
    } catch (err) {
      console.error('Failed to load doctors:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setDebouncedSearch(search);
    setCurrentPage(1);
  };

  const resetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setSpecialty('All Specialties');
    setCity('All Cities');
    setMinRating('');
    setExperience('');
    setMaxFee(10000);
    setSortBy('rating');
    setCurrentPage(1);
  };

  // Initialize Leaflet Map when switching to Map view
  useEffect(() => {
    if (viewMode !== 'map' || !mapRef.current) return;

    const initMap = async () => {
      if (typeof window.L === 'undefined') {
        const script = document.createElement('script');
        script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        script.onload = () => setupLeafletMap();
        document.head.appendChild(script);
      } else {
        setupLeafletMap();
      }
    };

    const setupLeafletMap = async () => {
      if (!mapRef.current || typeof window.L === 'undefined') return;

      if (!leafletInstance.current) {
        leafletInstance.current = window.L.map(mapRef.current).setView([20.5937, 78.9629], 5);
        window.L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap &copy; CARTO',
        }).addTo(leafletInstance.current);
      }

      leafletInstance.current.invalidateSize();

      // Fetch map coordinates
      try {
        const mapData = await apiFetch('/doctors/map');
        const mapDocs = mapData.doctors || [];

        const bounds = [];
        mapDocs.forEach((doc) => {
          const coords = doc.location?.coordinates;
          if (coords && coords.lat && coords.lng) {
            bounds.push([coords.lat, coords.lng]);
            const popupHtml = `
              <div style="font-family: sans-serif; font-size: 13px;">
                <strong style="color: #0f172a; font-size: 14px;">${doc.name}</strong><br />
                <span style="color: #0d9488; font-weight: bold;">${doc.specialization}</span><br />
                <span style="color: #64748b;">${doc.clinicName || 'Clinic'}</span><br />
                <strong style="color: #0f172a;">Fee: ₹${doc.consultationFee || 500}</strong><br />
                <a href="/doctors/${doc._id}" style="display: inline-block; margin-top: 6px; background: #0d9488; color: #fff; padding: 3px 10px; border-radius: 4px; text-decoration: none; font-weight: bold;">Book Visit</a>
              </div>
            `;
            window.L.marker([coords.lat, coords.lng])
              .addTo(leafletInstance.current)
              .bindPopup(popupHtml);
          }
        });

        if (bounds.length > 0) {
          leafletInstance.current.fitBounds(bounds, { padding: [40, 40] });
        }
      } catch (err) {
        console.error('Error populating map markers:', err);
      }
    };

    initMap();
  }, [viewMode]);

  return (
    <div style={{ padding: '2.5rem 0 4rem', minHeight: '80vh' }}>
      <div className="container">
        {/* Page Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '2.2rem', color: 'var(--navy-dark)' }}>Find Medical Specialists</h1>
            <p style={{ color: 'var(--navy-muted)', fontSize: '0.95rem', margin: 0 }}>
              Explore certified hospital doctors, check real-time availability, and reserve consultation slots.
            </p>
          </div>

          {/* View Toggle */}
          <div style={{
            display: 'flex',
            gap: '4px',
            background: '#ffffff',
            border: '1px solid var(--border-light)',
            padding: '4px',
            borderRadius: '10px',
            boxShadow: 'var(--shadow-sm)',
          }}>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '0.5rem 0.95rem',
                border: 'none',
                borderRadius: '8px',
                background: viewMode === 'grid' ? 'var(--primary)' : 'transparent',
                color: viewMode === 'grid' ? '#ffffff' : 'var(--navy-slate)',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              <Grid size={16} />
              <span>Cards Grid</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('map')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '0.5rem 0.95rem',
                border: 'none',
                borderRadius: '8px',
                background: viewMode === 'map' ? 'var(--primary)' : 'transparent',
                color: viewMode === 'map' ? '#ffffff' : 'var(--navy-slate)',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              <MapIcon size={16} />
              <span>Hospital Map</span>
            </button>
          </div>
        </div>

        {/* Layout: Filters Sidebar + Doctor Results */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '260px 1fr',
          gap: '1.75rem',
          alignItems: 'flex-start',
        }} className="doctors-layout">
          {/* FILTER SIDEBAR */}
          <aside style={{
            background: '#ffffff',
            borderRadius: '16px',
            padding: '1.35rem',
            border: '1px solid var(--border-light)',
            boxShadow: 'var(--shadow-sm)',
            position: 'sticky',
            top: '90px',
          }} className="doctors-sidebar">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, color: 'var(--navy-dark)' }}>
                <Filter size={18} color="var(--primary)" />
                <span>Filter Doctors</span>
              </div>
              <button
                type="button"
                onClick={resetFilters}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--navy-muted)',
                  fontSize: '0.78rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  cursor: 'pointer',
                }}
              >
                <RotateCcw size={12} />
                <span>Reset</span>
              </button>
            </div>

            {/* Keyword Search */}
            <form onSubmit={handleSearchSubmit} className="form-group">
              <label className="form-label" style={{ fontSize: '0.82rem' }}>Doctor or Clinic Name</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="E.g. Sharma, Apollo..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </form>

            {/* Specialty */}
            <div className="form-group">
              <label className="form-label" style={{ fontSize: '0.82rem' }}>Medical Specialty</label>
              <select
                className="form-select"
                value={specialty}
                onChange={(e) => { setSpecialty(e.target.value); setCurrentPage(1); }}
              >
                {SPECIALTIES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            {/* City */}
            <div className="form-group">
              <label className="form-label" style={{ fontSize: '0.82rem' }}>City Location</label>
              <select
                className="form-select"
                value={city}
                onChange={(e) => { setCity(e.target.value); setCurrentPage(1); }}
              >
                <option value="All Cities">All Cities</option>
                <option value="New Delhi">New Delhi</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Bangalore">Bangalore</option>
                <option value="Chennai">Chennai</option>
                <option value="Hyderabad">Hyderabad</option>
                <option value="Kolkata">Kolkata</option>
                <option value="Pune">Pune</option>
                <option value="Gurugram">Gurugram</option>
              </select>
            </div>

            {/* Minimum Experience */}
            <div className="form-group">
              <label className="form-label" style={{ fontSize: '0.82rem' }}>Clinical Experience</label>
              <select
                className="form-select"
                value={experience}
                onChange={(e) => { setExperience(e.target.value); setCurrentPage(1); }}
              >
                <option value="">Any Experience</option>
                <option value="3">3+ Years</option>
                <option value="5">5+ Years</option>
                <option value="10">10+ Years (Senior Specialists)</option>
              </select>
            </div>

            {/* Minimum Rating */}
            <div className="form-group">
              <label className="form-label" style={{ fontSize: '0.82rem' }}>Patient Rating</label>
              <select
                className="form-select"
                value={minRating}
                onChange={(e) => { setMinRating(e.target.value); setCurrentPage(1); }}
              >
                <option value="">Any Rating</option>
                <option value="4.5">★ 4.5 & Above (Top Rated)</option>
                <option value="4.0">★ 4.0 & Above</option>
              </select>
            </div>

            {/* Max Fee Slider */}
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                <label className="form-label" style={{ fontSize: '0.82rem', margin: 0 }}>Max Fee</label>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary)' }}>
                  {maxFee >= 10000 ? 'Any Fee' : `₹${maxFee}`}
                </span>
              </div>
              <input
                type="range"
                min="300"
                max="10000"
                step="100"
                value={maxFee}
                onChange={(e) => { setMaxFee(Number(e.target.value)); setCurrentPage(1); }}
                style={{ width: '100%', accentColor: 'var(--primary)' }}
              />
            </div>

            {/* Sort Order */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.82rem' }}>Sort Results By</label>
              <select
                className="form-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="rating">Highest Rated First</option>
                <option value="experience">Most Experienced First</option>
                <option value="fee_asc">Consultation Fee: Low to High</option>
                <option value="fee_desc">Consultation Fee: High to Low</option>
              </select>
            </div>
          </aside>

          {/* MAIN RESULTS CONTAINER */}
          <div>
            {/* Results count bar */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.25rem',
              color: 'var(--navy-muted)',
              fontSize: '0.9rem',
            }}>
              <span>
                Showing <strong>{doctors.length}</strong> of <strong>{totalDoctors}</strong> verified doctors
              </span>
            </div>

            {/* MAP VIEW */}
            {viewMode === 'map' ? (
              <div style={{
                background: '#ffffff',
                border: '1px solid var(--border-light)',
                borderRadius: '16px',
                overflow: 'hidden',
                boxShadow: 'var(--shadow-sm)',
              }}>
                <div ref={mapRef} style={{ width: '100%', height: '580px' }} />
              </div>
            ) : (
              /* GRID VIEW */
              <>
                {loading ? (
                  <div style={{ textAlign: 'center', padding: '4rem 0' }}>
                    <div style={{ display: 'inline-block', width: '38px', height: '38px', border: '3px solid #e2e8f0', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                    <p style={{ marginTop: '0.75rem', color: 'var(--navy-muted)' }}>Fetching verified clinicians...</p>
                  </div>
                ) : doctors.length === 0 ? (
                  <div style={{
                    background: '#ffffff',
                    borderRadius: '16px',
                    padding: '3rem',
                    textAlign: 'center',
                    border: '1px solid var(--border-light)',
                  }}>
                    <Building2 size={48} color="#cbd5e1" style={{ margin: '0 auto 1rem' }} />
                    <h3 style={{ color: 'var(--navy-dark)', marginBottom: '0.5rem' }}>No doctors found</h3>
                    <p style={{ color: 'var(--navy-muted)', fontSize: '0.9rem', maxWidth: '420px', margin: '0 auto 1.5rem' }}>
                      We couldn't find any doctors matching your selected filters. Try broadening your criteria.
                    </p>
                    <button type="button" onClick={resetFilters} className="btn btn-outline btn-sm">
                      Reset All Filters
                    </button>
                  </div>
                ) : (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(265px, 1fr))',
                    gap: '1.35rem',
                  }}>
                    {doctors.map((doc) => (
                      <DoctorCard key={doc._id} doctor={doc} />
                    ))}
                  </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: '0.5rem',
                    marginTop: '2.5rem',
                  }}>
                    <button
                      type="button"
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage((p) => p - 1)}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '0.5rem 0.75rem' }}
                    >
                      <ChevronLeft size={16} />
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                      <button
                        key={pg}
                        type="button"
                        onClick={() => setCurrentPage(pg)}
                        className={`btn btn-sm ${currentPage === pg ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ minWidth: '36px', fontWeight: 700 }}
                      >
                        {pg}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage((p) => p + 1)}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '0.5rem 0.75rem' }}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .doctors-layout {
            grid-template-columns: 1fr !important;
          }
          .doctors-sidebar {
            position: static !important;
          }
        }
      `}</style>
    </div>
  );
};
