import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProviderCard from '../components/ProviderCard';
import MapView from '../components/MapView';
import PaymentModal from '../components/PaymentModal';
import Chat from '../components/Chat';
import { bookingsApi, providersApi } from '../services/api';
import { calculateDistanceInKm } from '../utils/distance';
import { recommendProviders } from '../utils/recommendation';

const DEFAULT_LOCATION = {
  lat: 13.0827,
  lng: 80.2707,
};

const MAX_DISTANCE_KM = 15;
const LOCAL_BOOKINGS_KEY = 'smartlocal_local_bookings';

const formatPriceInr = (value) => `\u20B9${value}`;

const CATEGORY_CONFIG = [
  { id: 'all', label: 'All Services', icon: '\uD83C\uDFE0', keywords: [] },
  {
    id: 'electrician',
    label: 'Electrician',
    icon: '\u26A1',
    keywords: ['electrician', 'electrical'],
  },
  { id: 'plumber', label: 'Plumber', icon: '\uD83D\uDEBF', keywords: ['plumber'] },
  {
    id: 'cleaning',
    label: 'Cleaning',
    icon: '\uD83E\uDDF9',
    keywords: ['cleaning', 'cleaner', 'house help'],
  },
  {
    id: 'repair',
    label: 'Repair',
    icon: '\uD83D\uDD27',
    keywords: ['repair', 'carpenter'],
  },
  {
    id: 'ac-service',
    label: 'AC Service',
    icon: '\u2744\uFE0F',
    keywords: ['technician', 'ac'],
  },
];

const DEMO_PROVIDERS = [
  {
    id: 'demo-ravi-electrician',
    name: 'Ravi Electrician',
    service: 'Electrician',
    price: 300,
    rating: 4.5,
    location: { lat: 13.0827, lng: 80.2707 },
    description: 'Trusted home wiring, switchboard, and fan repair specialist.',
    experienceLabel: '6 yrs experience',
    responseTime: 'Responds in 20 mins',
    availability: 'Available today',
    imageLabel: 'RE',
  },
  {
    id: 'demo-suresh-plumber',
    name: 'Suresh Plumber',
    service: 'Plumber',
    price: 250,
    rating: 4.2,
    location: { lat: 13.05, lng: 80.25 },
    description: 'Quick pipe leak fixes, bathroom fittings, and water line repairs.',
    experienceLabel: '5 yrs experience',
    responseTime: 'Responds in 30 mins',
    availability: 'Available today',
    imageLabel: 'SP',
  },
  {
    id: 'demo-amit-ac-repair',
    name: 'Amit AC Repair',
    service: 'Technician',
    price: 500,
    rating: 4.8,
    location: { lat: 13.1, lng: 80.3 },
    description: 'AC cooling issues, servicing, and appliance diagnostics.',
    experienceLabel: '8 yrs experience',
    responseTime: 'Responds in 15 mins',
    availability: 'Available in 1 hour',
    imageLabel: 'AA',
  },
  {
    id: 'demo-raj-cleaner',
    name: 'Raj Cleaner',
    service: 'Cleaning',
    price: 220,
    rating: 4.4,
    location: { lat: 13.07, lng: 80.24 },
    description: 'Deep cleaning for kitchens, living rooms, and small apartments.',
    experienceLabel: '4 yrs experience',
    responseTime: 'Responds in 25 mins',
    availability: 'Available today',
    imageLabel: 'RC',
  },
  {
    id: 'demo-deepak-ac-repair',
    name: 'Deepak AC Repair',
    service: 'Technician',
    price: 450,
    rating: 4.6,
    location: { lat: 13.11, lng: 80.26 },
    description: 'AC gas refill, filter cleaning, and cooling optimization.',
    experienceLabel: '7 yrs experience',
    responseTime: 'Responds in 18 mins',
    availability: 'Available this evening',
    imageLabel: 'DA',
  },
  {
    id: 'demo-mohan-carpenter',
    name: 'Mohan Carpenter',
    service: 'Repair',
    price: 380,
    rating: 4.7,
    location: { lat: 13.04, lng: 80.28 },
    description: 'Furniture repair, shelf fitting, and wooden fixture adjustments.',
    experienceLabel: '9 yrs experience',
    responseTime: 'Responds in 35 mins',
    availability: 'Available tomorrow morning',
    imageLabel: 'MC',
  },
  {
    id: 'demo-sunita-house-help',
    name: 'Sunita House Help',
    service: 'Cleaning',
    price: 200,
    rating: 4.3,
    location: { lat: 13.09, lng: 80.22 },
    description: 'Regular home cleaning, dusting, and kitchen upkeep support.',
    experienceLabel: '5 yrs experience',
    responseTime: 'Responds in 40 mins',
    availability: 'Available today',
    imageLabel: 'SH',
  },
  {
    id: 'demo-arjun-electrician',
    name: 'Arjun Electrician',
    service: 'Electrical',
    price: 320,
    rating: 4.7,
    location: { lat: 13.13, lng: 80.31 },
    description: 'Lighting setup, inverter wiring, and minor electrical repairs.',
    experienceLabel: '7 yrs experience',
    responseTime: 'Responds in 22 mins',
    availability: 'Available in 2 hours',
    imageLabel: 'AE',
  },
  {
    id: 'demo-kiran-plumber',
    name: 'Kiran Plumber',
    service: 'Plumber',
    price: 260,
    rating: 4.1,
    location: { lat: 13.06, lng: 80.29 },
    description: 'Tap replacement, wash basin work, and pipeline maintenance.',
    experienceLabel: '4 yrs experience',
    responseTime: 'Responds in 28 mins',
    availability: 'Available today',
    imageLabel: 'KP',
  },
  {
    id: 'demo-priya-clean-care',
    name: 'Priya Clean Care',
    service: 'Cleaning',
    price: 240,
    rating: 4.6,
    location: { lat: 13.03, lng: 80.27 },
    description: 'Move-in cleaning, bedroom refresh, and bathroom sanitization.',
    experienceLabel: '6 yrs experience',
    responseTime: 'Responds in 24 mins',
    availability: 'Available this afternoon',
    imageLabel: 'PC',
  },
  {
    id: 'demo-vikram-repair',
    name: 'Vikram Repair Works',
    service: 'Repair',
    price: 410,
    rating: 4.5,
    location: { lat: 13.12, lng: 80.23 },
    description: 'Curtain rods, wall fixtures, and small home repair jobs.',
    experienceLabel: '8 yrs experience',
    responseTime: 'Responds in 26 mins',
    availability: 'Available tomorrow morning',
    imageLabel: 'VR',
  },
  {
    id: 'demo-neha-home-services',
    name: 'Neha Home Services',
    service: 'House Help',
    price: 230,
    rating: 4.4,
    location: { lat: 13.08, lng: 80.32 },
    description: 'Daily help for tidying, organization, and light cleaning tasks.',
    experienceLabel: '5 yrs experience',
    responseTime: 'Responds in 32 mins',
    availability: 'Available today',
    imageLabel: 'NH',
  },
];

function getCategoryMeta(serviceType) {
  const normalizedValue = serviceType.toLowerCase();
  const matchingCategory = CATEGORY_CONFIG.find(
    (category) =>
      category.id !== 'all' &&
      category.keywords.some((keyword) => normalizedValue.includes(keyword))
  );

  return matchingCategory || { id: 'all', label: 'General Service', icon: '\uD83C\uDFE0' };
}

function readLocalBookings() {
  const value = localStorage.getItem(LOCAL_BOOKINGS_KEY);
  return value ? JSON.parse(value) : [];
}

function Home() {
  const navigate = useNavigate();
  const [providers, setProviders] = useState([]);
  const [providersLoading, setProvidersLoading] = useState(true);
  const [providersError, setProvidersError] = useState('');
  const [locationLoading, setLocationLoading] = useState(true);
  const [locationError, setLocationError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [userLocation, setUserLocation] = useState(DEFAULT_LOCATION);
  const [selectedProviderId, setSelectedProviderId] = useState(null);
  const [mapCenter, setMapCenter] = useState(DEFAULT_LOCATION);
  const [bookingLoadingId, setBookingLoadingId] = useState('');
  const [bookingMessage, setBookingMessage] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [bookingHistory, setBookingHistory] = useState([]);
  const [bookedProviderIds, setBookedProviderIds] = useState([]);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [activeProvider, setActiveProvider] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    service: '',
    date: '',
    time: '',
    address: '',
  });

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationError('Location access unavailable. Using Chennai as the default location.');
      setLocationLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coordinates = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };

        setUserLocation(coordinates);
        setMapCenter(coordinates);
        setLocationLoading(false);
      },
      () => {
        setUserLocation(DEFAULT_LOCATION);
        setMapCenter(DEFAULT_LOCATION);
        setLocationError('Location permission denied. Using Chennai as the default location.');
        setLocationLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
      }
    );
  }, []);

  useEffect(() => {
    if (locationLoading) {
      return;
    }

    let mounted = true;

    const fetchProviders = async () => {
      try {
        setProvidersLoading(true);
        setProvidersError('');

        const response = await providersApi.getAll();

        if (mounted) {
          setProviders(Array.isArray(response.data) ? response.data : []);
        }
      } catch (_fetchError) {
        if (mounted) {
          setProvidersError('Unable to load providers right now. Showing demo providers.');
          setProviders([]);
        }
      } finally {
        if (mounted) {
          setProvidersLoading(false);
        }
      }
    };

    fetchProviders();

    return () => {
      mounted = false;
    };
  }, [locationLoading]);

  useEffect(() => {
    const token = localStorage.getItem('smartlocal_token');

    if (!token) {
      return;
    }

    let mounted = true;

    const fetchBookingHistory = async () => {
      try {
        const response = await bookingsApi.getUserHistory();

        if (mounted) {
          setBookingHistory([...readLocalBookings(), ...response.data]);
        }
      } catch (_requestError) {
        if (mounted) {
          setBookingHistory(readLocalBookings());
        }
      }
    };

    fetchBookingHistory();

    return () => {
      mounted = false;
    };
  }, []);

  const combinedProviders = useMemo(() => {
    const normalizedApiProviders = providers.map((provider) => ({
      ...provider,
      id: provider._id || provider.id,
    }));
    const apiProviderIds = new Set(normalizedApiProviders.map((provider) => provider.id));
    const demoProviders = DEMO_PROVIDERS.filter((provider) => !apiProviderIds.has(provider.id));

    return [...normalizedApiProviders, ...demoProviders];
  }, [providers]);

  const processedProviders = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();

    const enrichedProviders = combinedProviders
      .map((provider) => {
        const serviceType = provider.serviceType || provider.service;
        const categoryMeta = getCategoryMeta(serviceType);
        const distance = calculateDistanceInKm(userLocation, provider.location);

        return {
          ...provider,
          id: provider._id || provider.id,
          serviceType,
          categoryId: categoryMeta.id,
          categoryIcon: categoryMeta.icon,
          priceValue: Number(provider.price) || 0,
          priceLabel:
            typeof provider.price === 'number'
              ? formatPriceInr(provider.price)
              : provider.price,
          area: provider.area || provider.description || 'Nearby service area',
          distance,
          distanceText: `${distance.toFixed(1)} km`,
          experienceLabel: provider.experienceLabel || 'Verified local pro',
          responseTime: provider.responseTime || 'Responds today',
          availability: provider.availability || 'Available today',
          imageLabel: provider.imageLabel || provider.name.slice(0, 2).toUpperCase(),
          isBooked:
            provider.isBooked || bookedProviderIds.includes(provider._id || provider.id),
          isTopRated: Number(provider.rating) >= 4.7,
        };
      })
      .sort((firstProvider, secondProvider) => {
        if (firstProvider.distance !== secondProvider.distance) {
          return firstProvider.distance - secondProvider.distance;
        }

        return secondProvider.rating - firstProvider.rating;
      });

    const nearbyProviders = enrichedProviders.filter(
      (provider) => provider.distance <= MAX_DISTANCE_KM
    );
    let providerPool = nearbyProviders.length > 0 ? nearbyProviders : enrichedProviders;

    if (activeCategory !== 'all') {
      providerPool = providerPool.filter((provider) => provider.categoryId === activeCategory);
    }

    if (normalizedSearch) {
      providerPool = providerPool.filter((provider) => {
        const haystack = `${provider.name} ${provider.serviceType} ${provider.area}`.toLowerCase();
        return haystack.includes(normalizedSearch);
      });
    }

    return providerPool;
  }, [activeCategory, bookedProviderIds, combinedProviders, searchQuery, userLocation]);

  const topRatedProviders = useMemo(
    () => processedProviders.filter((provider) => provider.isTopRated).slice(0, 3),
    [processedProviders]
  );

  const recommendedProviders = useMemo(() => {
    const lastBookedService = bookingHistory[0]?.service || '';

    return recommendProviders(
      {
        lastBookedService,
      },
      processedProviders
    );
  }, [bookingHistory, processedProviders]);

  useEffect(() => {
    if (!processedProviders.length) {
      setSelectedProviderId(null);
      return;
    }

    const selectedProviderStillVisible = processedProviders.some(
      (provider) => provider.id === selectedProviderId
    );

    if (!selectedProviderStillVisible) {
      setSelectedProviderId(processedProviders[0].id);
      setMapCenter(processedProviders[0].location);
    }
  }, [processedProviders, selectedProviderId]);

  const selectedProvider =
    processedProviders.find((provider) => provider.id === selectedProviderId) || null;

  const handleProviderSelect = useCallback((provider) => {
    setSelectedProviderId(provider.id);
    setMapCenter(provider.location);
  }, []);

  const handleBookingInputChange = useCallback((event) => {
    const { name, value } = event.target;

    setBookingForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
  }, []);

  const handleBookClick = useCallback(
    (provider) => {
      const token = localStorage.getItem('smartlocal_token');

      if (!token) {
        navigate('/login');
        return;
      }

      setActiveProvider(provider);
      setBookingForm({
        service: provider.serviceType,
        date: '',
        time: '',
        address: '',
      });
      setBookingError('');
      setBookingMessage('');
      setBookingModalOpen(true);
    },
    [navigate]
  );

  const handleBookingSubmit = useCallback((event) => {
    event.preventDefault();
    setBookingModalOpen(false);
    setPaymentModalOpen(true);
  }, []);

  const handlePaymentSuccess = useCallback(async () => {
    if (!activeProvider) {
      return;
    }

    try {
      setBookingLoadingId(activeProvider.id);
      setBookingError('');
      setBookingMessage('');

      let createdBooking;

      if (String(activeProvider.id).startsWith('demo-')) {
        createdBooking = {
          _id: `local-${Date.now()}`,
          providerId: {
            name: activeProvider.name,
            price: activeProvider.priceValue,
          },
          service: bookingForm.service,
          date: bookingForm.date,
          time: bookingForm.time,
          address: bookingForm.address,
          price: activeProvider.priceValue,
          status: 'confirmed',
          paymentStatus: 'paid',
        };

        localStorage.setItem(
          LOCAL_BOOKINGS_KEY,
          JSON.stringify([createdBooking, ...readLocalBookings()])
        );
      } else {
        const response = await bookingsApi.create({
          providerId: activeProvider.id,
          service: bookingForm.service,
          date: bookingForm.date,
          time: bookingForm.time,
          address: bookingForm.address,
        });

        createdBooking = response.data.booking;
      }

      setProviders((currentProviders) =>
        currentProviders.map((currentProvider) =>
          (currentProvider._id || currentProvider.id) === activeProvider.id
            ? { ...currentProvider, isBooked: true }
            : currentProvider
        )
      );
      setBookedProviderIds((currentIds) =>
        currentIds.includes(activeProvider.id) ? currentIds : [activeProvider.id, ...currentIds]
      );
      setBookingHistory((currentHistory) => [createdBooking, ...currentHistory]);
      setPaymentModalOpen(false);
      setActiveProvider(null);
      setBookingMessage('Payment successful');
    } catch (requestError) {
      setBookingError(
        requestError.response?.data?.message || 'Unable to create booking right now.'
      );
      setPaymentModalOpen(false);
    } finally {
      setBookingLoadingId('');
    }
  }, [activeProvider, bookingForm]);

  const handleExploreServices = () => {
    const providersSection = document.getElementById('providers-section');
    providersSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section className="page">
      <div className="container home-shell">
        <section className="hero hero-upgraded">
          <div className="hero-content">
            <p className="eyebrow">Find trusted local help</p>
            <h1>Find Trusted Local Services Instantly</h1>
            <p className="hero-text">
              Book electricians, plumbers, cleaners & more in seconds with verified
              professionals, instant availability, and transparent pricing.
            </p>

            <div className="hero-search-bar">
              <div className="hero-search-input">
                <span className="hero-search-icon" aria-hidden="true" />
                <input
                  type="text"
                  placeholder="Search by service or provider name"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </div>
              <button
                type="button"
                className="btn btn-primary hero-cta"
                onClick={handleExploreServices}
              >
                Explore Services
              </button>
            </div>

            <div className="hero-meta-row">
              <span className="hero-location-pill">
                \uD83D\uDCCD You are in Chennai
              </span>
              <span className="hero-location-pill">
                {processedProviders.length} services nearby
              </span>
            </div>

            <div className="hero-trust-bar">
              <div className="hero-trust-item">
                <strong>{combinedProviders.length}+</strong>
                <span>Verified professionals</span>
              </div>
              <div className="hero-trust-item">
                <strong>15 min</strong>
                <span>Average response window</span>
              </div>
              <div className="hero-trust-item">
                <strong>4.8/5</strong>
                <span>Customer satisfaction</span>
              </div>
            </div>
          </div>

          <div className="hero-showcase">
            <div className="hero-showcase-card">
              <span className="hero-showcase-label">Top rated today</span>
              <strong>{topRatedProviders[0]?.name || 'Amit AC Repair'}</strong>
              <p>{topRatedProviders[0]?.serviceType || 'Technician'} • {topRatedProviders[0]?.priceLabel || '₹500'}</p>
            </div>
            <div className="hero-showcase-grid">
              <div className="hero-mini-card">
                <span>Availability</span>
                <strong>Same-day bookings</strong>
              </div>
              <div className="hero-mini-card">
                <span>Coverage</span>
                <strong>Across Chennai</strong>
              </div>
            </div>
            <div className="hero-insight-card">
              <span className="hero-showcase-label">Why users choose SmartLocal</span>
              <p>
                Live map discovery, fast booking flow, clear pricing, and support chat
                in one polished experience.
              </p>
            </div>
          </div>
        </section>

        <div className="section-header">
          <h2>Categories</h2>
          <p>Browse services by category and jump straight to the providers you need.</p>
        </div>

        <div className="category-grid category-grid-scroll">
          {CATEGORY_CONFIG.map((category) => (
            <button
              key={category.id}
              type="button"
              className={
                activeCategory === category.id
                  ? 'category-card category-card-active'
                  : 'category-card'
              }
              onClick={() => setActiveCategory(category.id)}
            >
              <span className="category-icon">{category.icon}</span>
              <strong>{category.label}</strong>
            </button>
          ))}
        </div>

        <div className="section-header">
          <h2>Recommended for You</h2>
          <p>Smart suggestions based on distance, price, and your past booking activity.</p>
        </div>

        <div className="recommendation-strip">
          {recommendedProviders.map((provider) => (
            <button
              key={`recommended-${provider.id}`}
              type="button"
              className="recommendation-card"
              onClick={() => handleProviderSelect(provider)}
            >
              <span className="recommendation-service">
                {provider.categoryIcon} {provider.serviceType}
              </span>
              <strong>{provider.name}</strong>
              <span>{provider.priceLabel}</span>
              <span>{provider.distanceText} away</span>
            </button>
          ))}
        </div>

        <div className="section-header">
          <h2>Top-rated providers</h2>
          <p>Highly rated professionals trusted by local households.</p>
        </div>

        <div className="top-rated-strip">
          {topRatedProviders.map((provider) => (
            <div key={`top-rated-${provider.id}`} className="top-rated-card">
              <div className="provider-avatar provider-avatar-small">{provider.imageLabel}</div>
              <div>
                <strong>{provider.name}</strong>
                <p>{provider.serviceType} • {provider.priceLabel}</p>
              </div>
            </div>
          ))}
        </div>

        <div id="providers-section" className="section-header">
          <h2>Nearby Providers</h2>
          <p>Explore professionals near you, compare options, and book instantly.</p>
        </div>

        {providersLoading || locationLoading ? (
          <div className="status-card">Detecting your location and loading providers...</div>
        ) : null}
        {providersError ? <div className="status-card error">{providersError}</div> : null}
        {locationError ? <div className="status-card error">{locationError}</div> : null}
        {bookingMessage ? <div className="status-card success">{bookingMessage}</div> : null}
        {bookingError ? <div className="status-card error">{bookingError}</div> : null}

        {!providersLoading ? (
          <div className="home-layout home-layout-polished">
            <div className="providers-panel">
              <div className="providers-panel-header">
                <h3>{activeCategory === 'all' ? 'All nearby services' : 'Filtered services'}</h3>
                <span>{processedProviders.length} matches</span>
              </div>

              {processedProviders.length > 0 ? (
                <div className="provider-list provider-grid-layout">
                  {processedProviders.map((provider) => (
                    <ProviderCard
                      key={provider.id}
                      provider={provider}
                      onSelect={handleProviderSelect}
                      isSelected={provider.id === selectedProviderId}
                      onBook={handleBookClick}
                      bookingLoading={bookingLoadingId === provider.id}
                    />
                  ))}
                </div>
              ) : (
                <div className="status-card empty-state">
                  No providers found for your search or selected category.
                </div>
              )}
            </div>

            <div className="right-panel-stack">
              <MapView
                userLocation={userLocation}
                providers={processedProviders}
                selectedProvider={selectedProvider}
                mapCenter={mapCenter}
                onProviderSelect={handleProviderSelect}
              />
              <Chat roomId="smartlocal-support" bookings={bookingHistory} />
            </div>
          </div>
        ) : null}
      </div>

      {bookingModalOpen && activeProvider ? (
        <div className="modal-overlay" onClick={() => setBookingModalOpen(false)}>
          <div
            className="booking-modal modal-animated"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="booking-modal-header">
              <div>
                <p className="eyebrow">Complete Booking</p>
                <h2>{activeProvider.name}</h2>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setBookingModalOpen(false)}
              >
                x
              </button>
            </div>

            <form className="booking-form" onSubmit={handleBookingSubmit}>
              <label htmlFor="service">Service</label>
              <input
                id="service"
                name="service"
                value={bookingForm.service}
                onChange={handleBookingInputChange}
                required
              />

              <div className="booking-form-grid">
                <div>
                  <label htmlFor="date">Date</label>
                  <input
                    id="date"
                    name="date"
                    type="date"
                    value={bookingForm.date}
                    onChange={handleBookingInputChange}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="time">Time</label>
                  <input
                    id="time"
                    name="time"
                    type="time"
                    value={bookingForm.time}
                    onChange={handleBookingInputChange}
                    required
                  />
                </div>
              </div>

              <label htmlFor="address">Address</label>
              <textarea
                id="address"
                name="address"
                rows="4"
                value={bookingForm.address}
                onChange={handleBookingInputChange}
                placeholder="Enter full service address"
                required
              />

              <div className="booking-modal-footer">
                <div className="booking-price-chip">{activeProvider.priceLabel}</div>
                <button type="submit" className="btn btn-primary">
                  Proceed to Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <PaymentModal
        isOpen={paymentModalOpen}
        amount={activeProvider?.priceLabel || formatPriceInr(0)}
        onClose={() => setPaymentModalOpen(false)}
        onSuccess={handlePaymentSuccess}
      />
    </section>
  );
}

export default Home;
