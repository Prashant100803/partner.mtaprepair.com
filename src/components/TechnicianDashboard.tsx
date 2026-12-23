import React, { useState, useEffect, useRef } from 'react';
import { mediaUrl, siteUrl, SOCKET_URL } from '@shared/config/runtime';
import { realCoords } from '@shared/utils/geo';
import { io, Socket } from 'socket.io-client';
import { 
  Wrench, 
  MapPin, 
  Phone, 
  Navigation, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  LogOut, 
  Radio, 
  Play, 
  Check, 
  X, 
  FileText, 
  DollarSign, 
  ShieldCheck, 
  RefreshCw,
  Smartphone,
  ChevronRight,
  User,
  Activity,
  Video,
  Camera,
  ExternalLink,
  KeyRound,
  Battery,
  Layers,
  Map as MapIcon
} from 'lucide-react';
import { useTechnicianAuth } from '../context/TechnicianAuthContext';
import { api } from '../services/api';
import { Booking } from '@shared/types';
import { LiveTrackingMap } from '@shared/components/LiveTrackingMap';
import { useFeatures } from '@shared/utils/features';

export const TechnicianDashboard: React.FC<{ onBackToHome?: () => void }> = ({ onBackToHome }) => {
  const { technician, logout, updateAvailability, refreshProfile } = useTechnicianAuth();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'active' | 'today' | 'history'>('active');
  const [selectedBookingForMap, setSelectedBookingForMap] = useState<string | null>(null);

  // Live GPS Telemetry State (only used while ENABLE_LIVE_TRACKING is on)
  const { liveTracking } = useFeatures();
  const [gpsActive, setGpsActive] = useState<boolean>(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [lastCoords, setLastCoords] = useState<{ lat: number; lng: number; accuracy?: number; speed?: number; heading?: number } | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const socketRef = useRef<Socket | null>(null);

  // Modals for actions
  const [otpModal, setOtpModal] = useState<{ open: boolean; bookingId: string } | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);

  const [estimateModal, setEstimateModal] = useState<{ open: boolean; bookingId: string } | null>(null);
  const [estimateForm, setEstimateForm] = useState({ partsCost: 3500, serviceCost: 999, discount: 200, notes: '' });

  const [qcModal, setQcModal] = useState<{ open: boolean; bookingId: string } | null>(null);
  const [qcChecklist, setQcChecklist] = useState({
    displayTouchPassed: true,
    cameraPassed: true,
    audioSpeakerPassed: true,
    chargingPassed: true,
    networkWifiPassed: true,
    notes: 'Multi-point diagnostics 100% verified.'
  });

  const [paymentModal, setPaymentModal] = useState<{ open: boolean; bookingId: string; amount: number } | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Cash' | 'Card'>('UPI');
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  // Socket.IO Setup for real-time location streaming (not opened while live tracking is off)
  useEffect(() => {
    if (!liveTracking) return;
    const socket = io(SOCKET_URL, {
      // default transports: polling first, upgrade to WebSocket when the server allows it
      auth: { token: localStorage.getItem('mtap_technician_token') || '' }
    });
    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [liveTracking]);

  // Fetch technician bookings
  const loadBookings = async () => {
    try {
      setLoading(true);
      const data = await api.getTechnicianBookings();
      setBookings(data);
    } catch (err: any) {
      console.error('Failed to load bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
    const interval = setInterval(loadBookings, 15000);
    return () => clearInterval(interval);
  }, []);

  // Live GPS Geolocation Streaming Effect
  const startGpsStreaming = (bookingId?: string) => {
    if (!liveTracking) return;
    if (!('geolocation' in navigator)) {
      setGpsError('Geolocation is not supported by your browser/device.');
      return;
    }

    setGpsActive(true);
    setGpsError(null);

    // Real battery level where the browser exposes it (Chrome/Android); otherwise none is sent
    let batteryLevel: number | undefined;
    const nav = navigator as Navigator & { getBattery?: () => Promise<{ level: number }> };
    nav.getBattery?.().then((b) => { batteryLevel = Math.round(b.level * 100); }).catch(() => { /* not available */ });

    const onGpsError = (err: GeolocationPositionError) => {
      if (err.code === err.PERMISSION_DENIED) {
        // Stop cleanly so the app doesn't claim it is sharing a location
        if (watchIdRef.current !== null) { navigator.geolocation.clearWatch(watchIdRef.current); watchIdRef.current = null; }
        setGpsActive(false);
        setGpsError('Location permission is blocked. Allow location for this site in your browser settings, then tap Start Journey again so the customer can follow you live.');
      } else if (err.code === err.TIMEOUT) {
        setGpsError('Still waiting for a GPS fix - move to an open area. Tracking continues automatically.');
      } else {
        setGpsError('GPS position unavailable right now. Tracking will resume when the device finds a signal.');
      }
    };

    const handlePos = (pos: GeolocationPosition) => {
      const { latitude, longitude, accuracy, speed, heading } = pos.coords;
      const cleanLat = Number(latitude.toFixed(6));
      const cleanLng = Number(longitude.toFixed(6));

      setLastCoords({
        lat: cleanLat,
        lng: cleanLng,
        accuracy: Math.round(accuracy),
        speed: speed || 0,
        heading: heading || 0
      });

      // 1. Emit live coordinates to Socket.IO for instant client animation
      if (socketRef.current && socketRef.current.connected) {
        socketRef.current.emit('technician:location-update', {
          technicianId: technician?.technicianId || 'TECH-001',
          bookingId,
          latitude: cleanLat,
          longitude: cleanLng,
          accuracy: accuracy || 5,
          speed: speed || 0,
          heading: heading || 0,
          ...(batteryLevel !== undefined ? { batteryLevel } : {})
        });
      }

      // 2. Also persist to REST endpoint
      api.postGpsLocation({
        bookingId,
        latitude: cleanLat,
        longitude: cleanLng,
        accuracy: accuracy || 5,
        speed: speed || 0,
        heading: heading || 0
      }).catch(console.error);
    };

    navigator.geolocation.getCurrentPosition(
      handlePos,
      onGpsError,
      { enableHighAccuracy: true, timeout: 15000 }
    );

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      handlePos,
      onGpsError,
      { enableHighAccuracy: true, maximumAge: 3000 }
    );
  };

  const stopGpsStreaming = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setGpsActive(false);
  };

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // Action Dispatcher
  const handleAction = async (bookingId: string, actionEndpoint: string, payload: any = {}) => {
    setActionLoading(true);
    try {
      if (actionEndpoint === 'start-journey' && liveTracking) {
        startGpsStreaming(bookingId);
      }

      await api.technicianAction(bookingId, actionEndpoint, payload);
      await loadBookings();

      if (actionEndpoint === 'complete-service' || actionEndpoint === 'arrived') {
        if (actionEndpoint === 'complete-service') {
          stopGpsStreaming();
        }
      }
    } catch (err: any) {
      alert(err.message || `Failed to perform action: ${actionEndpoint}`);
    } finally {
      setActionLoading(false);
    }
  };

  // OTP Verification Handler
  const handleVerifyOtp = async () => {
    if (!otpModal?.bookingId) return;
    if (!otpInput.trim() || otpInput.trim().length !== 4) {
      setOtpError('Please enter the 4-digit code provided by customer.');
      return;
    }

    setActionLoading(true);
    setOtpError(null);
    try {
      await api.technicianAction(otpModal.bookingId, 'verify-service-otp', { otp: otpInput.trim() });
      setOtpModal(null);
      setOtpInput('');
      await loadBookings();
    } catch (err: any) {
      setOtpError(err.message || 'Invalid OTP code. Please verify with customer.');
    } finally {
      setActionLoading(false);
    }
  };

  const activeBookings = bookings.filter(b => 
    !['Service Completed', 'Cancelled', 'Completed'].includes(b.status)
  );

  const completedBookings = bookings.filter(b => 
    ['Service Completed', 'Completed'].includes(b.status)
  );

  return (
    <div className="min-h-screen bg-[#F5F5F5] text-black pb-16">
      
      {/* Top Navbar */}
      <header className="bg-black text-white px-4 sm:px-6 py-3.5 sticky top-0 z-30 shadow-md">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#F9C935] flex items-center justify-center font-black text-black">
              M
            </div>
            <div>
              <span className="font-black text-sm tracking-tight text-white block">MTap Field Terminal</span>
              <span className="text-[10px] text-slate-400 font-mono">
                {technician?.name} ({technician?.technicianId})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <select
              value={technician?.availabilityStatus || 'Available'}
              onChange={(e) => updateAvailability(e.target.value as any)}
              className="bg-slate-900 text-xs font-black px-2.5 py-1.5 rounded-lg border border-slate-700 text-[#F9C935] outline-none cursor-pointer"
            >
              <option value="Available">● Available</option>
              <option value="On Job">● On Job</option>
              <option value="Offline">○ Offline</option>
            </select>

            <button
              onClick={logout}
              title="Logout"
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        
        {/* GPS Live Telemetry Status Banner (live tracking on) / notice (off) */}
        {!liveTracking ? (
          <div data-testid="live-tracking-coming-soon" className="rounded-2xl p-4 border border-slate-200 bg-white shadow-sm flex items-center gap-3">
            <span className="w-3 h-3 rounded-full bg-slate-300 shrink-0" />
            <div>
              <div className="text-xs font-black text-black flex flex-wrap items-center gap-2">
                <span>Live Tracking Coming Soon</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-black text-[#F9C935]">Under Development</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Your location is not shared. Keep updating each job with the buttons below; customers see every status change.</div>
            </div>
          </div>
        ) : (
        <div className={`rounded-2xl p-4 border shadow-sm flex flex-wrap items-center justify-between gap-3 transition-colors ${
          gpsActive ? 'bg-emerald-50 border-emerald-300' : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`relative flex items-center justify-center`}>
              {gpsActive && <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 animate-ping absolute" />}
              <span className={`w-3 h-3 rounded-full ${gpsActive ? 'bg-emerald-600' : 'bg-slate-300'}`} />
            </div>
            <div>
              <div className="text-xs font-black text-black flex items-center gap-2">
                <span>Live Location Sharing:</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                  gpsActive ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-200 text-slate-600'
                }`}>
                  {gpsActive ? '● Streaming to Customer' : 'Standby'}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                {lastCoords 
                  ? `Lat: ${lastCoords.lat}, Lng: ${lastCoords.lng} (Accuracy: ±${lastCoords.accuracy || 0}m | Speed: ${Math.round((lastCoords.speed || 0) * 3.6)} km/h)`
                  : 'Coordinates collected and streamed only during active assigned journeys'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!gpsActive ? (
              <button
                onClick={() => startGpsStreaming()}
                className="px-3.5 py-1.5 bg-[#F9C935] hover:bg-[#eab308] text-black text-xs font-black rounded-xl transition-all shadow-xs flex items-center gap-1.5"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Test GPS Signal</span>
              </button>
            ) : (
              <button
                onClick={stopGpsStreaming}
                className="px-3.5 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 text-xs font-bold rounded-xl transition-all"
              >
                Pause GPS Stream
              </button>
            )}
          </div>
        </div>
        )}

        {gpsError && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
            <span>{gpsError}</span>
          </div>
        )}

        {/* Tab Filters */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab('active')}
            className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-black transition-all shrink-0 ${
              activeTab === 'active' 
                ? 'bg-black text-[#F9C935] shadow-sm' 
                : 'bg-white text-slate-600 hover:text-black border border-slate-200'
            }`}
          >
            Active & Assigned Jobs ({activeBookings.length})
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-black transition-all shrink-0 ${
              activeTab === 'history' 
                ? 'bg-black text-[#F9C935] shadow-sm' 
                : 'bg-white text-slate-600 hover:text-black border border-slate-200'
            }`}
          >
            Completed History ({completedBookings.length})
          </button>

          <button
            onClick={loadBookings}
            className="ml-auto p-2 bg-white hover:bg-slate-100 text-slate-600 rounded-xl border border-slate-200 transition-colors shrink-0"
            title="Refresh jobs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Bookings List */}
        {loading && bookings.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center text-slate-400 font-bold text-xs space-y-2">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#F9C935]" />
            <p>Syncing assigned repairs from dispatch...</p>
          </div>
        ) : (activeTab === 'active' ? activeBookings : completedBookings).length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center text-slate-500 font-medium text-xs space-y-2 border border-slate-200">
            <Wrench className="w-8 h-8 text-slate-300 mx-auto" />
            <h4 className="font-bold text-black text-sm">No bookings in this tab</h4>
            <p>New customer service requests will appear here when assigned to you.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {(activeTab === 'active' ? activeBookings : completedBookings).map((booking) => {
              // Navigate to the customer's pinned location, or their written address when none was pinned
              const custPoint = realCoords(booking.customerCoordinates);
              const destination = custPoint ? `${custPoint[0]},${custPoint[1]}` : encodeURIComponent([booking.address, booking.area].filter(Boolean).join(', '));
              const googleMapsNavUrl = `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=driving`;
              const isShowingMap = selectedBookingForMap === booking.bookingId;

              return (
                <div
                  key={booking.bookingId}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4 transition-all hover:border-slate-300"
                >
                  {/* Card Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-black uppercase tracking-wider text-black bg-[#F9C935] px-2.5 py-0.5 rounded-md font-mono shadow-xs">
                        {booking.bookingId}
                      </span>
                      <span className="text-xs font-bold text-slate-500">
                        {booking.preferredDate} ({booking.preferredTime})
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-slate-900 text-white flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F9C935] animate-pulse" />
                        {booking.status}
                      </span>
                    </div>
                  </div>

                  {/* Customer & Device Information */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1.5">
                      <div className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                        Customer & Doorstep Destination
                      </div>
                      <div className="font-black text-black text-sm">{booking.customerName}</div>
                      <div className="text-slate-600 flex items-center gap-1.5 font-mono">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <a href={`tel:${booking.mobile}`} className="hover:underline font-bold text-black">
                          {booking.mobile}
                        </a>
                      </div>
                      <div className="text-slate-700 flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                        <span className="font-medium">{booking.address}, {booking.area}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5 sm:border-l sm:border-slate-100 sm:pl-4">
                      <div className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                        Device & Issue
                      </div>
                      <div className="font-black text-black text-sm flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-slate-600" />
                        <span>{booking.brand?.name} {booking.model?.name}</span>
                      </div>
                      <div className="text-brand-600 font-bold">{booking.service?.name}</div>
                      {booking.problemDescription && (
                        <div className="text-slate-500 text-[11px] bg-slate-50 p-2 rounded-lg border border-slate-100">
                          "{booking.problemDescription}"
                        </div>
                      )}

                      {/* Customer Media Clips */}
                      {(booking.deviceVideo || booking.devicePhoto) && (
                        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                          {booking.deviceVideo && (
                            <a
                              href={mediaUrl(booking.deviceVideo)}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-colors"
                            >
                              <Video className="w-3.5 h-3.5 text-amber-700" />
                              <span>Play 10-12s Video Clip ↗</span>
                            </a>
                          )}
                          {booking.devicePhoto && (
                            <a
                              href={mediaUrl(booking.devicePhoto)}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-900 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-colors"
                            >
                              <Camera className="w-3.5 h-3.5 text-blue-700" />
                              <span>View Phone Photo ↗</span>
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Navigation & Turn-by-Turn Bar (if on journey or nearby) */}
                  <div className="flex flex-wrap items-center gap-2.5 p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <a
                      href={googleMapsNavUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-xs transition-transform active:scale-95"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Open Turn-by-Turn in Google Maps ↗</span>
                    </a>

                    {liveTracking && (
                    <button
                      type="button"
                      onClick={() => setSelectedBookingForMap(isShowingMap ? null : booking.bookingId)}
                      className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-800 rounded-xl text-xs font-bold border border-slate-200 flex items-center gap-1.5 transition-colors"
                    >
                      <MapIcon className="w-3.5 h-3.5 text-slate-600" />
                      <span>{isShowingMap ? 'Hide Route Map' : 'View Live Road Route'}</span>
                    </button>
                    )}
                  </div>

                  {/* Expandable Live Route Map View */}
                  {liveTracking && isShowingMap && (
                    <div className="h-64 rounded-xl overflow-hidden border border-slate-200">
                      <LiveTrackingMap
                        technicianLocation={lastCoords ? {
                          latitude: lastCoords.lat,
                          longitude: lastCoords.lng,
                          speed: lastCoords.speed,
                          heading: lastCoords.heading
                        } : booking.liveJourney?.currentLocation}
                        customerLocation={booking.customerCoordinates}
                        routePolyline={booking.liveJourney?.routePolyline}
                        technicianName={technician?.name || 'Technician'}
                        isJourneyActive={booking.liveJourney?.isActive}
                        statusText={booking.status}
                      />
                    </div>
                  )}

                  {/* ACTION CONTROLS (State Machine Steps) */}
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    
                    {/* Step 1: Accept or Reject Booking */}
                    {booking.status === 'Technician Assigned' && (
                      <>
                        <button
                          onClick={() => handleAction(booking.bookingId, 'accept')}
                          disabled={actionLoading}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
                        >
                          <Check className="w-4 h-4" />
                          <span>Accept Booking</span>
                        </button>

                        <button
                          onClick={() => {
                            const reason = prompt('Reason for declining this booking:');
                            if (reason !== null) handleAction(booking.bookingId, 'reject', { reason });
                          }}
                          disabled={actionLoading}
                          className="px-3 py-2 bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 rounded-xl text-xs font-bold transition-all"
                        >
                          Decline
                        </button>
                      </>
                    )}

                    {/* Step 2: Start Journey */}
                    {['Technician Accepted Booking'].includes(booking.status) && (
                      <button
                        onClick={() => handleAction(booking.bookingId, 'start-journey')}
                        disabled={actionLoading}
                        className="px-4 py-2.5 bg-[#F9C935] hover:bg-[#eab308] text-black rounded-xl text-xs font-black flex items-center gap-2 shadow-md active:scale-95 transition-all"
                      >
                        <Navigation className="w-4 h-4" />
                        <span>{liveTracking ? 'Start Journey (Enable Live GPS)' : 'Start Journey'}</span>
                      </button>
                    )}

                    {/* Step 3: Arrived at Customer Location */}
                    {['Technician Started Journey', 'Technician On The Way', 'Technician Nearby'].includes(booking.status) && (
                      <button
                        onClick={() => handleAction(booking.bookingId, 'arrived')}
                        disabled={actionLoading}
                        className="px-4 py-2.5 bg-black hover:bg-slate-800 text-[#F9C935] rounded-xl text-xs font-black flex items-center gap-2 shadow-md active:scale-95 transition-all"
                      >
                        <MapPin className="w-4 h-4" />
                        <span>Arrived at Doorstep</span>
                      </button>
                    )}

                    {/* Step 4: Verify Doorstep Handover Service OTP */}
                    {booking.status === 'Technician Arrived' && (
                      <button
                        onClick={() => {
                          setOtpModal({ open: true, bookingId: booking.bookingId });
                          setOtpInput('');
                          setOtpError(null);
                        }}
                        className="px-4 py-2.5 bg-[#F9C935] text-black rounded-xl text-xs font-black flex items-center gap-2 shadow-md active:scale-95"
                      >
                        <KeyRound className="w-4 h-4" />
                        <span>Verify Customer 4-digit OTP</span>
                      </button>
                    )}

                    {/* Step 5: Start Inspection */}
                    {booking.status === 'Repair Inspection Started' && (
                      <button
                        onClick={() => setEstimateModal({ open: true, bookingId: booking.bookingId })}
                        className="px-4 py-2 bg-[#F9C935] text-black rounded-xl text-xs font-black flex items-center gap-1.5 shadow-sm active:scale-95"
                      >
                        <FileText className="w-4 h-4" />
                        <span>Generate Repair Estimate</span>
                      </button>
                    )}

                    {/* Step 6: Start Repair */}
                    {['Customer Approved Estimate', 'Repair Estimate Generated'].includes(booking.status) && (
                      <button
                        onClick={() => handleAction(booking.bookingId, 'start-repair')}
                        disabled={actionLoading}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 active:scale-95"
                      >
                        <Play className="w-4 h-4" />
                        <span>Start Repair Execution</span>
                      </button>
                    )}

                    {/* Step 7: Complete Repair */}
                    {booking.status === 'Repair In Progress' && (
                      <button
                        onClick={() => handleAction(booking.bookingId, 'complete-repair')}
                        disabled={actionLoading}
                        className="px-4 py-2 bg-black text-[#F9C935] rounded-xl text-xs font-black flex items-center gap-1.5 active:scale-95"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Mark Repair Completed</span>
                      </button>
                    )}

                    {/* Step 8: Complete Quality Check */}
                    {['Repair Completed', 'Quality Check In Progress'].includes(booking.status) && (
                      <button
                        onClick={() => setQcModal({ open: true, bookingId: booking.bookingId })}
                        className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-sm active:scale-95"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Run 12-Point QC Checklist</span>
                      </button>
                    )}

                    {/* Step 9: Complete Service & Settle Payment */}
                    {['Quality Check Completed', 'Payment Pending'].includes(booking.status) && (
                      <button
                        onClick={() => setPaymentModal({ 
                          open: true, 
                          bookingId: booking.bookingId, 
                          amount: booking.estimate?.totalCost || booking.price || 4999 
                        })}
                        className="px-5 py-2.5 bg-[#F9C935] hover:bg-[#eab308] text-black rounded-xl text-xs font-black flex items-center gap-2 shadow-md active:scale-95"
                      >
                        <DollarSign className="w-4 h-4" />
                        <span>Collect Payment & Complete Service</span>
                      </button>
                    )}

                    {/* Customer Preview Link */}
                    <a
                      href={siteUrl('storefront', `/track-repair?repairId=${booking.bookingId}`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-auto text-xs font-bold text-slate-500 hover:text-black flex items-center gap-1"
                    >
                      <span>Preview Customer View</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </a>

                  </div>
                </div>
              );
            })}
          </div>
        )}

      </main>

      {/* MODAL: Customer Service OTP Verification */}
      {otpModal?.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#F9C935] flex items-center justify-center text-black font-black">
                  <KeyRound className="w-4 h-4" />
                </div>
                <h3 className="font-black text-sm text-black">Verify Customer OTP</h3>
              </div>
              <button onClick={() => setOtpModal(null)} className="text-slate-400 hover:text-black">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Ask the customer to show the 4-digit Service OTP displayed on their MTap Tracking screen to authorize device handover.
            </p>

            <div className="space-y-2">
              <input
                type="text"
                maxLength={4}
                autoFocus
                placeholder="0 0 0 0"
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                className="w-full text-center text-3xl font-black font-mono tracking-widest py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl outline-none focus:border-[#F9C935] focus:bg-white"
              />
              {otpError && (
                <p className="text-xs text-red-600 font-bold flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{otpError}</span>
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setOtpModal(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading || otpInput.length !== 4}
                onClick={handleVerifyOtp}
                className="px-5 py-2.5 bg-[#F9C935] hover:bg-[#eab308] text-black font-black text-xs rounded-xl shadow-md disabled:opacity-50"
              >
                {actionLoading ? 'Verifying...' : 'Confirm & Start Inspection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Generate Repair Estimate */}
      {estimateModal?.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-sm text-black">Generate Repair Estimate</h3>
              <button onClick={() => setEstimateModal(null)} className="text-slate-400 hover:text-black">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Parts Cost (₹)</label>
                <input
                  type="number"
                  value={estimateForm.partsCost}
                  onChange={(e) => setEstimateForm({ ...estimateForm, partsCost: Number(e.target.value) })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Service & Labor Fee (₹)</label>
                <input
                  type="number"
                  value={estimateForm.serviceCost}
                  onChange={(e) => setEstimateForm({ ...estimateForm, serviceCost: Number(e.target.value) })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Discount (₹)</label>
                <input
                  type="number"
                  value={estimateForm.discount}
                  onChange={(e) => setEstimateForm({ ...estimateForm, discount: Number(e.target.value) })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold font-mono text-emerald-600"
                />
              </div>

              <div className="p-3 bg-slate-50 rounded-xl font-bold flex justify-between items-center text-sm">
                <span>Total Customer Cost:</span>
                <span className="font-black text-black">
                  ₹{Math.max(0, estimateForm.partsCost + estimateForm.serviceCost - estimateForm.discount)}
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Technician Notes</label>
                <textarea
                  placeholder="e.g. Verified genuine display panel replacement. Touch sensor calibrated."
                  value={estimateForm.notes}
                  onChange={(e) => setEstimateForm({ ...estimateForm, notes: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs resize-none h-20"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setEstimateModal(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  handleAction(estimateModal.bookingId, 'generate-estimate', estimateForm);
                  setEstimateModal(null);
                }}
                className="px-5 py-2.5 bg-[#F9C935] text-black font-black text-xs rounded-xl shadow-md"
              >
                Send Estimate to Customer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Complete Quality Check */}
      {qcModal?.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-sm text-black">12-Point Quality Checklist</h3>
              <button onClick={() => setQcModal(null)} className="text-slate-400 hover:text-black">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              {[
                { key: 'displayTouchPassed', label: '1. Display Clarity & Touch Digitizer' },
                { key: 'cameraPassed', label: '2. Front & Rear Camera Focus' },
                { key: 'audioSpeakerPassed', label: '3. Earpiece & Loudspeaker' },
                { key: 'chargingPassed', label: '4. Fast Charging & Port Diagnostics' },
                { key: 'networkWifiPassed', label: '5. Cellular, Wi-Fi & Bluetooth' }
              ].map(({ key, label }) => (
                <label key={key} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-100 cursor-pointer">
                  <span className="font-bold text-slate-700">{label}</span>
                  <input
                    type="checkbox"
                    checked={(qcChecklist as any)[key]}
                    onChange={(e) => setQcChecklist({ ...qcChecklist, [key]: e.target.checked })}
                    className="w-4 h-4 rounded text-black focus:ring-0"
                  />
                </label>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setQcModal(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  handleAction(qcModal.bookingId, 'complete-qc', { checklist: qcChecklist });
                  setQcModal(null);
                }}
                className="px-5 py-2.5 bg-emerald-600 text-white font-black text-xs rounded-xl shadow-md"
              >
                Certify & Approve QC
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Complete Service & Payment */}
      {paymentModal?.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-sm text-black">Collect Payment & Finish Job</h3>
              <button onClick={() => setPaymentModal(null)} className="text-slate-400 hover:text-black">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-4 bg-slate-50 rounded-2xl text-center border border-slate-200">
                <div className="text-[10px] uppercase font-bold text-slate-400">Total Invoice Amount</div>
                <div className="text-3xl font-black text-black mt-1">₹{paymentModal.amount}</div>
                <div className="text-[10px] text-emerald-600 font-bold mt-1">
                  6-Month MTap Assured Warranty Included
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Payment Method</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['UPI', 'Cash', 'Card'] as const).map(method => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`py-2 rounded-xl text-xs font-black border transition-all ${
                        paymentMethod === method 
                          ? 'bg-black text-[#F9C935] border-black shadow-sm' 
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setPaymentModal(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  handleAction(paymentModal.bookingId, 'complete-service', {
                    paymentMethod,
                    amount: paymentModal.amount
                  });
                  setPaymentModal(null);
                }}
                className="px-5 py-2.5 bg-[#F9C935] text-black font-black text-xs rounded-xl shadow-md"
              >
                Complete Doorstep Service
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
