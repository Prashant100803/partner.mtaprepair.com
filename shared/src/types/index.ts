export interface Brand {
  _id: string;
  name: string;
  slug: string;
  logo?: string;
  description?: string;
  order: number;
  isActive: boolean;
  popular: boolean;
}

export interface DeviceModel {
  _id: string;
  name: string;
  slug: string;
  brandId: string | Brand;
  brandName: string;
  image?: string;
  releaseYear: number;
  series?: string;
  isActive: boolean;
  featured: boolean;
  order: number;
}

export interface RepairService {
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  image?: string;
  basePrice: number;
  warranty: string;
  estimatedTime: string;
  highlights: string[];
  isActive: boolean;
  order: number;
}

export interface ModelServicePricing {
  serviceId: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  warranty: string;
  turnaroundTime: string;
  isAvailable: boolean;
  notes?: string;
  isCustom?: boolean;
}

export type RepairStatus =
  | 'Booking Received'
  | 'Booking Confirmed'
  | 'Technician Assigned'
  | 'Technician Accepted Booking'
  | 'Technician Started Journey'
  | 'Technician On The Way'
  | 'Technician Arrived'
  | 'Repair Inspection Started'
  | 'Repair Estimate Generated'
  | 'Customer Approved Estimate'
  | 'Repair In Progress'
  | 'Repair Completed'
  | 'Quality Check In Progress'
  | 'Quality Check Completed'
  | 'Payment Pending'
  | 'Payment Completed'
  | 'Service Completed'
  | 'Cancelled'
  | 'Rejected'
  | 'Pending'
  | 'Confirmed'
  | 'In Progress'
  | 'Completed';

export interface StatusHistoryItem {
  status: string;
  title?: string;
  description?: string;
  updatedBy?: string;
  role?: 'System' | 'Admin' | 'Technician' | 'Customer';
  timestamp: string;
}

export interface TechnicianSummary {
  technicianId?: string;
  name?: string;
  phone?: string;
  profileImage?: string;
  verificationBadge?: boolean;
  specialization?: string;
  rating?: number;
  assignedAt?: string;
  acceptedAt?: string;
}

export interface LiveJourney {
  isActive: boolean;
  startedAt?: string;
  arrivedAt?: string;
  completedAt?: string;
  currentLocation?: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    speed?: number;
    heading?: number;
    recordedAt?: string;
  };
  technicianLocation?: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    speed?: number;
    heading?: number;
    updatedAt?: string;
  };
  customerCoordinates?: {
    latitude: number;
    longitude: number;
  };
  etaMinutes?: number;
  distanceKm?: number;
  routePolyline?: { lat: number; lng: number }[];
  turnByTurnUrl?: string;
  batteryLevel?: number;
}

export interface RepairEstimate {
  isGenerated: boolean;
  partsCost: number;
  serviceCost: number;
  discount: number;
  totalCost: number;
  notes?: string;
  isApprovedByCustomer: boolean;
  generatedAt?: string;
  approvedAt?: string;
}

export interface QualityCheck {
  isCompleted: boolean;
  displayTouchPassed?: boolean;
  cameraPassed?: boolean;
  audioSpeakerPassed?: boolean;
  chargingPassed?: boolean;
  networkWifiPassed?: boolean;
  notes?: string;
  completedAt?: string;
}

export interface PaymentDetails {
  status: 'Pending' | 'Completed' | 'Cash on Delivery' | 'Paid Online';
  method?: string;
  amount?: number;
  transactionId?: string;
  paidAt?: string;
}

export interface Booking {
  _id?: string;
  bookingId: string;
  repairId?: string;
  customerName: string;
  mobile: string;
  maskedMobile?: string;
  email?: string;
  address: string;
  area: string;
  pincode?: string;
  customerCoordinates?: {
    latitude: number;
    longitude: number;
  };
  preferredDate: string;
  preferredTime: string;
  serviceType: 'Doorstep Repair' | 'Service Centre Visit';
  brand: {
    id?: string;
    name: string;
    slug?: string;
    logo?: string;
  };
  model: {
    id?: string;
    name: string;
    image?: string;
  };
  service: {
    id?: string;
    name: string;
  };
  price: number;
  warranty?: string;
  problemDescription?: string;
  devicePhoto?: string;
  deviceVideo?: string;
  status: RepairStatus;
  technician?: TechnicianSummary | null;
  statusHistory?: StatusHistoryItem[];
  liveJourney?: LiveJourney;
  estimate?: RepairEstimate | null;
  qualityCheck?: QualityCheck | null;
  payment?: PaymentDetails;
  technicianNotes?: string;
  createdAt?: string;
}

export interface Technician {
  _id: string;
  technicianId: string;
  name: string;
  phone: string;
  email: string;
  profileImage: string;
  verificationBadge: boolean;
  specialization: string;
  experience: string;
  rating: number;
  totalRepairs: number;
  availabilityStatus: 'Available' | 'On Job' | 'Offline';
  currentLocation?: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    speed?: number;
    heading?: number;
    updatedAt?: string;
  };
  activeBookingId?: string | null;
  isActive: boolean;
}

export interface WebsiteSettings {
  _id?: string;
  websiteName: string;
  tagline: string;
  businessPhone: string;
  businessWhatsApp: string;
  businessEmail: string;
  workingHours: string;
  serviceArea: string;
  doorstepEnabled: boolean;
  serviceCentreEnabled: boolean;
  websiteLogo?: string;
  heroHeading: string;
  heroDescription: string;
  heroImage?: string;
  heroTrustIndicators: string[];
  aboutHeading: string;
  aboutDescription: string;
  aboutImage?: string;
  aboutPoints: string[];
  footerText: string;
  socialFacebook: string;
  socialInstagram: string;
  socialTwitter: string;
}

export interface AdminUser {
  _id: string;
  username: string;
  email: string;
  name: string;
  role: string;
  token?: string;
}

export interface ContactInquiry {
  _id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'New' | 'In Review' | 'Resolved';
  createdAt: string;
}
