import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BookingModal from '../components/BookingModal';
import Chat from '../components/Chat';
import MapView from '../components/MapView';
import PaymentModal from '../components/PaymentModal';
import ProviderCard from '../components/ProviderCard';
import { bookingsApi, providersApi } from '../services/api';
import { calculateDistanceInKm } from '../utils/distance';
import { recommendProviders } from '../utils/recommendation';

const DEFAULT_LOCATION = {
  lat: 13.0827,
  lng: 80.2707,
};

const MAX_DISTANCE_KM = 15;
const LOCAL_BOOKINGS_KEY = 'smartlocal_local_bookings';
const LOCAL_PROVIDER_OVERRIDES_KEY = 'smartlocal_provider_overrides';

const formatPrice = (value) => `Rs. ${value}`;

const CATEGORY_CONFIG = [
  { id: 'all', label: 'All Services', icon: 'ALL', keywords: [] },
  { id: 'electrician', label: 'Electrician', icon: 'EL', keywords: ['electrician', 'electrical'] },
  { id: 'plumber', label: 'Plumber', icon: 'PL', keywords: ['plumber'] },
  { id: 'cleaning', label: 'Cleaning', icon: 'CL', keywords: ['cleaning', 'cleaner', 'house help'] },
  { id: 'repair', label: 'Repair', icon: 'RP', keywords: ['repair', 'carpenter'] },
  { id: 'ac-service', label: 'AC Service', icon: 'AC', keywords: ['technician', 'ac'] },
];

const DEFAULT_AVAILABILITY = {
  monday: ['9:00-11:00', '2:00-4:00', '5:00-7:00'],
  tuesday: ['10:00-12:00', '3:00-5:00'],
  wednesday: ['9:00-11:00'],
  thursday: ['1:00-3:00'],
  friday: ['11:00-1:00'],
  saturday: ['10:00-2:00'],
  sunday: [],
};

const DAY_KEYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const DEMO_PROVIDERS = [
  {
    id: 'demo-ravi-electrician',
    name: 'Ravi Electrician',
    service: 'Electrician',
    pricePerHour: 300,
    averageRating: 4.5,
    location: { lat: 13.0827, lng: 80.2707 },
    description: 'Trusted home wiring, switchboard, and fan repair specialist.',
    experienceLabel: '6 yrs experience',
    responseTime: 'Responds in 20 mins',
    availability: DEFAULT_AVAILABILITY,
    imageLabel: 'RE',
  },
  {
    id: 'demo-suresh-plumber',
    name: 'Suresh Plumber',
    service: 'Plumber',
    pricePerHour: 250,
    averageRating: 4.2,
    location: { lat: 13.05, lng: 80.25 },
    description: 'Quick pipe leak fixes, bathroom fittings, and water line repairs.',
    experienceLabel: '5 yrs experience',
    responseTime: 'Responds in 30 mins',
    availability: DEFAULT_AVAILABILITY,
    imageLabel: 'SP',
  },
  {
    id: 'demo-amit-ac-repair',
    name: 'Amit AC Repair',
    service: 'Technician',
    pricePerHour: 500,
    averageRating: 4.8,
    location: { lat: 13.1, lng: 80.3 },
    description: 'AC cooling issues, servicing, and appliance diagnostics.',
    experienceLabel: '8 yrs experience',
    responseTime: 'Responds in 15 mins',
    availability: DEFAULT_AVAILABILITY,
    imageLabel: 'AA',
  },
];

function readLocalBookings() {
  const value = localStorage.getItem(LOCAL_BOOKINGS_KEY);
  return value ? JSON.parse(value) : [];
}

function writeLocalBookings(bookings) {
  localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(bookings));
}

function readProviderOverrides() {
  const value = localStorage.getItem(LOCAL_PROVIDER_OVERRIDES_KEY);
  return value ? JSON.parse(value) : {};
}

function writeProviderOverride(provider) {
  const currentOverrides = readProviderOverrides();
  currentOverrides[provider.id || provider._id] = provider;
  localStorage.setItem(LOCAL_PROVIDER_OVERRIDES_KEY, JSON.stringify(currentOverrides));
}

function getCategoryMeta(serviceType) {
  const normalizedValue = serviceType.toLowerCase();
  const matchingCategory = CATEGORY_CONFIG.find(
    (category) =>
      category.id !== 'all' &&
      category.keywords.some((keyword) => normalizedValue.includes(keyword))
  );

  return matchingCategory || { id: 'all', label: 'General Service', icon: 'ALL' };
}

function getDayKey(dateText) {
  if (!dateText) {
    return '';
  }

  const dateValue = new Date(dateText);
  if (Number.isNaN(dateValue.getTime())) {
    return '';
  }

  return DAY_KEYS[dateValue.getDay()];
}

function getActiveProviderIds(bookings) {
  return bookings
    .filter((booking) => ['pending', 'accepted', 'confirmed'].includes(booking.status))
    .map((booking) => booking.providerId?._id || booking.providerId?.id || booking.providerId)
    .filter(Boolean);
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
  const [providerChatOpen, setProviderChatOpen] = useState(false);
  const [activeProvider, setActiveProvider] = useState(null);
  const [providerOverrides, setProviderOverrides] = useState(() => readProviderOverrides());
  const [availableSlots, setAvailableSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState('');
  const [selectedDateLabel, setSelectedDateLabel] = useState('');
  const [bookingForm, setBookingForm] = useState({
    service: '',
    date: '',
    selectedSlot: '',
    startTime: '',
    durationHours: 1,
    address: '',
  });

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationError('Location access unavailable. Using Chennai as default.');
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
        setLocationError('Location permission denied. Using Chennai as default.');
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
          const nextHistory = [...readLocalBookings(), ...response.data];
          setBookingHistory(nextHistory);
          setBookedProviderIds(getActiveProviderIds(nextHistory));
        }
      } catch (_requestError) {
        if (mounted) {
          const localHistory = readLocalBookings();
          setBookingHistory(localHistory);
          setBookedProviderIds(getActiveProviderIds(localHistory));
        }
      }
    };

    fetchBookingHistory();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const handleBookingUpdated = (event) => {
      const updatedBooking = event.detail;
      if (!updatedBooking) {
        return;
      }

      setBookingHistory((currentHistory) => {
        const nextHistory = currentHistory.map((booking) =>
          booking._id === updatedBooking._id ? { ...booking, ...updatedBooking } : booking
        );
        setBookedProviderIds(getActiveProviderIds(nextHistory));
        return nextHistory;
      });
    };

    window.addEventListener('smartlocal:booking-updated', handleBookingUpdated);
    return () => window.removeEventListener('smartlocal:booking-updated', handleBookingUpdated);
  }, []);

  useEffect(() => {
    const handleProviderUpdated = (event) => {
      const updatedProvider = event.detail;
      if (!updatedProvider) {
        return;
      }

      const normalizedProvider = {
        ...updatedProvider,
        id: updatedProvider.id || updatedProvider._id,
      };

      writeProviderOverride(normalizedProvider);
      setProviderOverrides(readProviderOverrides());
      setProviders((currentProviders) =>
        currentProviders.map((provider) =>
          (provider._id || provider.id) === normalizedProvider.id
            ? { ...provider, ...normalizedProvider }
            : provider
        )
      );
      setActiveProvider((currentProvider) =>
        currentProvider && (currentProvider._id || currentProvider.id) === normalizedProvider.id
          ? { ...currentProvider, ...normalizedProvider }
          : currentProvider
      );
    };

    window.addEventListener('smartlocal:provider-updated', handleProviderUpdated);
    return () => window.removeEventListener('smartlocal:provider-updated', handleProviderUpdated);
  }, []);

  const combinedProviders = useMemo(() => {
    const normalizedApiProviders = providers.map((provider) => ({
      ...provider,
      id: provider._id || provider.id,
    }));
    const apiProviderIds = new Set(normalizedApiProviders.map((provider) => provider.id));
    const demoProviders = DEMO_PROVIDERS.filter((provider) => !apiProviderIds.has(provider.id));

    return [...normalizedApiProviders, ...demoProviders].map((provider) => {
      const providerId = provider._id || provider.id;
      return {
        ...provider,
        ...(providerOverrides[providerId] || {}),
      };
    });
  }, [providerOverrides, providers]);

  const processedProviders = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();

    const enrichedProviders = combinedProviders
      .map((provider) => {
        const serviceType = provider.serviceType || provider.service;
        const categoryMeta = getCategoryMeta(serviceType);
        const distance = calculateDistanceInKm(userLocation, provider.location);
        const hourlyRate = Number(provider.pricePerHour || provider.price || 0);
        const ratingValue = Number(provider.averageRating || provider.rating || 0);

        return {
          ...provider,
          id: provider._id || provider.id,
          serviceType,
          categoryId: categoryMeta.id,
          categoryIcon: categoryMeta.icon,
          priceValue: hourlyRate,
          pricePerHour: hourlyRate,
          priceLabel: formatPrice(hourlyRate),
          hourlyPriceLabel: formatPrice(hourlyRate),
          area: provider.area || provider.description || 'Nearby service area',
          distance,
          distanceText: `${distance.toFixed(1)} km`,
          experienceLabel: provider.experienceLabel || 'Verified local pro',
          responseTime: provider.responseTime || 'Responds today',
          availability: provider.availability || DEFAULT_AVAILABILITY,
          imageLabel: provider.imageLabel || provider.name.slice(0, 2).toUpperCase(),
          isBooked: bookedProviderIds.includes(provider._id || provider.id),
          isTopRated: ratingValue >= 4.7,
          ratingValue: Number(ratingValue.toFixed(1)),
        };
      })
      .sort((firstProvider, secondProvider) => {
        if (firstProvider.distance !== secondProvider.distance) {
          return firstProvider.distance - secondProvider.distance;
        }

        return secondProvider.ratingValue - firstProvider.ratingValue;
      });

    const nearbyProviders = enrichedProviders.filter((provider) => provider.distance <= MAX_DISTANCE_KM);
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
    return recommendProviders({ lastBookedService }, processedProviders);
  }, [bookingHistory, processedProviders]);

  const selectedProvider = useMemo(
    () => processedProviders.find((provider) => provider.id === selectedProviderId) || null,
    [processedProviders, selectedProviderId]
  );

  useEffect(() => {
    if (!processedProviders.length) {
      setSelectedProviderId(null);
      return;
    }

    const selectedVisible = processedProviders.some((provider) => provider.id === selectedProviderId);
    if (!selectedVisible) {
      setSelectedProviderId(processedProviders[0].id);
      setMapCenter(processedProviders[0].location);
    }
  }, [processedProviders, selectedProviderId]);

  const currentBookingPayload = useMemo(() => {
    if (!activeProvider) {
      return null;
    }

    const hourlyRate = Number(activeProvider.pricePerHour || activeProvider.price || 0);
    const durationHours = Number(bookingForm.durationHours || 1);
    return {
      service: bookingForm.service,
      date: bookingForm.date,
      startTime: bookingForm.startTime,
      selectedSlot: bookingForm.selectedSlot,
      durationHours,
      address: bookingForm.address,
      totalPrice: hourlyRate * durationHours,
    };
  }, [activeProvider, bookingForm]);

  const refreshSlotsForDate = useCallback(
    async (provider, dateText) => {
      if (!provider || !dateText) {
        setAvailableSlots([]);
        setSlotsError('');
        setSelectedDateLabel('');
        return;
      }

      const dayKey = getDayKey(dateText);
      const dateLabel = new Date(dateText).toLocaleDateString([], {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
      });
      setSelectedDateLabel(dateLabel);
      setSlotsLoading(true);
      setSlotsError('');

      try {
        if (String(provider.id).startsWith('demo-')) {
          const allSlots = provider.availability?.[dayKey] || [];
          const unavailableSlots = bookingHistory
            .filter((booking) => {
              const bookingDate = new Date(booking.date).toISOString().slice(0, 10);
              return (
                (booking.providerId?.id || booking.providerId?._id || booking.providerId) === provider.id &&
                bookingDate === dateText &&
                booking.status !== 'cancelled'
              );
            })
            .map((booking) => booking.selectedSlot);

          setAvailableSlots(allSlots.filter((slot) => !unavailableSlots.includes(slot)));
        } else {
          const response = await providersApi.getSlots(provider.id, dateText);
          setAvailableSlots(response.data.availableSlots || []);
        }
      } catch (requestError) {
        setSlotsError(requestError.response?.data?.message || 'Unable to load slots.');
        setAvailableSlots([]);
      } finally {
        setSlotsLoading(false);
      }
    },
    [bookingHistory]
  );

  const handleProviderSelect = useCallback((provider) => {
    setSelectedProviderId(provider.id);
    setMapCenter(provider.location);
  }, []);

  const handleBookingInputChange = useCallback(
    async (event) => {
      const { name, value } = event.target;

      setBookingForm((currentForm) => {
        const nextForm = {
          ...currentForm,
          [name]: name === 'durationHours' ? Number(value) : value,
        };

        if (name === 'date') {
          nextForm.selectedSlot = '';
          nextForm.startTime = '';
        }

        return nextForm;
      });

      if (name === 'date' && activeProvider) {
        await refreshSlotsForDate(activeProvider, value);
      }
    },
    [activeProvider, refreshSlotsForDate]
  );

  const handleSlotSelect = useCallback((slot) => {
    const startTime = slot.split('-')[0].trim();
    setBookingForm((currentForm) => ({
      ...currentForm,
      selectedSlot: slot,
      startTime,
    }));
  }, []);

  const handleBookClick = useCallback(
    async (provider) => {
      const token = localStorage.getItem('smartlocal_token');
      if (!token) {
        navigate('/login');
        return;
      }

      setActiveProvider(provider);
      setBookingForm({
        service: provider.serviceType,
        date: '',
        selectedSlot: '',
        startTime: '',
        durationHours: 1,
        address: '',
      });
      setAvailableSlots([]);
      setSlotsError('');
      setSelectedDateLabel('');
      setBookingError('');
      setBookingMessage('');
      setBookingModalOpen(true);
    },
    [navigate]
  );

  const handleProviderChatOpen = useCallback((provider) => {
    setActiveProvider(provider);
    setProviderChatOpen(true);
  }, []);

  const handleBookingSubmit = useCallback(
    (event) => {
      event.preventDefault();
      if (!activeProvider || !bookingForm.selectedSlot) {
        return;
      }

      setBookingModalOpen(false);
      setPaymentModalOpen(true);
    },
    [activeProvider, bookingForm.selectedSlot]
  );

  const handlePaymentSuccess = useCallback(async () => {
    if (!activeProvider || !currentBookingPayload) {
      return;
    }

    try {
      setBookingLoadingId(activeProvider.id);
      setBookingError('');
      setBookingMessage('');
      let createdBooking;

      if (String(activeProvider.id).startsWith('demo-')) {
        const hasDuplicate = bookingHistory.some((booking) => {
          const bookingDate = new Date(booking.date).toISOString().slice(0, 10);
          return (
            (booking.providerId?.id || booking.providerId?._id || booking.providerId) === activeProvider.id &&
            bookingDate === currentBookingPayload.date &&
            booking.selectedSlot === currentBookingPayload.selectedSlot &&
            booking.status !== 'cancelled'
          );
        });

        if (hasDuplicate) {
          setBookingError('Selected slot is already booked.');
          return;
        }

        createdBooking = {
          _id: `local-${Date.now()}`,
          providerId: {
            id: activeProvider.id,
            name: activeProvider.name,
            service: activeProvider.serviceType,
            pricePerHour: activeProvider.pricePerHour,
            averageRating: activeProvider.ratingValue,
          },
          service: currentBookingPayload.service,
          date: currentBookingPayload.date,
          startTime: currentBookingPayload.startTime,
          time: currentBookingPayload.startTime,
          selectedSlot: currentBookingPayload.selectedSlot,
          durationHours: currentBookingPayload.durationHours,
          address: currentBookingPayload.address,
          totalPrice: currentBookingPayload.totalPrice,
          price: currentBookingPayload.totalPrice,
          status: 'confirmed',
          paymentStatus: 'paid',
          invoiceGenerated: false,
          invoiceId: '',
        };

        writeLocalBookings([createdBooking, ...readLocalBookings()]);
      } else {
        const response = await bookingsApi.create({
          providerId: activeProvider.id,
          service: currentBookingPayload.service,
          date: currentBookingPayload.date,
          startTime: currentBookingPayload.startTime,
          selectedSlot: currentBookingPayload.selectedSlot,
          durationHours: currentBookingPayload.durationHours,
          address: currentBookingPayload.address,
        });
        createdBooking = response.data.booking;
      }

      setBookedProviderIds((currentIds) =>
        currentIds.includes(activeProvider.id) ? currentIds : [activeProvider.id, ...currentIds]
      );
      setBookingHistory((currentHistory) => [createdBooking, ...currentHistory]);
      setAvailableSlots((currentSlots) =>
        currentSlots.filter((slot) => slot !== currentBookingPayload.selectedSlot)
      );
      setPaymentModalOpen(false);
      setActiveProvider(null);
      setBookingMessage('Booking created successfully');
    } catch (requestError) {
      setBookingError(requestError.response?.data?.message || 'Unable to create booking right now.');
      setPaymentModalOpen(false);
    } finally {
      setBookingLoadingId('');
    }
  }, [activeProvider, bookingHistory, currentBookingPayload]);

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
              Book electricians, plumbers, cleaners and home experts in seconds with
              verified professionals, slot-based booking, and transparent hourly pricing.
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
              <button type="button" className="btn btn-primary hero-cta" onClick={handleExploreServices}>
                Explore Services
              </button>
            </div>

            <div className="hero-meta-row">
              <span className="hero-location-pill">You are in Chennai</span>
              <span className="hero-location-pill">{processedProviders.length} services nearby</span>
            </div>
          </div>

          <div className="hero-showcase">
            <div className="hero-showcase-card">
              <span className="hero-showcase-label">Top rated today</span>
              <strong>{topRatedProviders[0]?.name || 'Amit AC Repair'}</strong>
              <p>
                {topRatedProviders[0]?.serviceType || 'Technician'} -{' '}
                {topRatedProviders[0]?.hourlyPriceLabel || 'Rs. 500'}/hour
              </p>
            </div>
            <div className="hero-showcase-grid">
              <div className="hero-mini-card">
                <span>Availability</span>
                <strong>Time-slot booking</strong>
              </div>
              <div className="hero-mini-card">
                <span>Coverage</span>
                <strong>Across Chennai</strong>
              </div>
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
              className={activeCategory === category.id ? 'category-card category-card-active' : 'category-card'}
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
              <span>{provider.hourlyPriceLabel}/hour</span>
              <span>{provider.distanceText} away</span>
            </button>
          ))}
        </div>

        <div className="section-header">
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
                      onChat={handleProviderChatOpen}
                      bookingLoading={bookingLoadingId === provider.id}
                    />
                  ))}
                </div>
              ) : (
                <div className="status-card empty-state">No providers found for current filters.</div>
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

      <BookingModal
        isOpen={bookingModalOpen}
        provider={activeProvider}
        formData={bookingForm}
        availableSlots={availableSlots}
        selectedDateLabel={selectedDateLabel}
        slotsLoading={slotsLoading}
        slotsError={slotsError}
        onChange={handleBookingInputChange}
        onSlotSelect={handleSlotSelect}
        onClose={() => setBookingModalOpen(false)}
        onSubmit={handleBookingSubmit}
      />

      <PaymentModal
        isOpen={paymentModalOpen}
        amount={formatPrice(currentBookingPayload?.totalPrice || 0)}
        onClose={() => setPaymentModalOpen(false)}
        onSuccess={handlePaymentSuccess}
      />

      {providerChatOpen && activeProvider ? (
        <div className="modal-overlay" onClick={() => setProviderChatOpen(false)}>
          <div className="provider-chat-modal modal-animated" onClick={(event) => event.stopPropagation()}>
            <Chat provider={activeProvider} title={`Chat with ${activeProvider.name}`} subtitle="Provider Chat" />
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default Home;
