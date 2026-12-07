export interface CityLocation {
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  timezoneOffsetMinutes: number;
  timezoneName: string;
}

export const CITIES: CityLocation[] = [
  // Major Indian Cities (IST +330)
  { name: 'New Delhi', region: 'Delhi', country: 'India', latitude: 28.6139, longitude: 77.2090, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Mumbai', region: 'Maharashtra', country: 'India', latitude: 19.0760, longitude: 72.8777, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Bengaluru', region: 'Karnataka', country: 'India', latitude: 12.9716, longitude: 77.5946, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Chennai', region: 'Tamil Nadu', country: 'India', latitude: 13.0827, longitude: 80.2707, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Kolkata', region: 'West Bengal', country: 'India', latitude: 22.5726, longitude: 88.3639, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Hyderabad', region: 'Telangana', country: 'India', latitude: 17.3850, longitude: 78.4867, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Pune', region: 'Maharashtra', country: 'India', latitude: 18.5204, longitude: 73.8567, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Ahmedabad', region: 'Gujarat', country: 'India', latitude: 23.0225, longitude: 72.5714, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Jaipur', region: 'Rajasthan', country: 'India', latitude: 26.9124, longitude: 75.7873, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Varanasi', region: 'Uttar Pradesh', country: 'India', latitude: 25.3176, longitude: 82.9739, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Ujjain', region: 'Madhya Pradesh', country: 'India', latitude: 23.1765, longitude: 75.7885, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Lucknow', region: 'Uttar Pradesh', country: 'India', latitude: 26.8467, longitude: 80.9462, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Prayagraj', region: 'Uttar Pradesh', country: 'India', latitude: 25.4358, longitude: 81.8463, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Ayodhya', region: 'Uttar Pradesh', country: 'India', latitude: 26.7922, longitude: 82.1998, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Haridwar', region: 'Uttarakhand', country: 'India', latitude: 29.9457, longitude: 78.1642, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Rishikesh', region: 'Uttarakhand', country: 'India', latitude: 30.0869, longitude: 78.2676, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Amritsar', region: 'Punjab', country: 'India', latitude: 31.6340, longitude: 74.8723, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Chandigarh', region: 'Chandigarh', country: 'India', latitude: 30.7333, longitude: 76.7794, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Shimla', region: 'Himachal Pradesh', country: 'India', latitude: 31.1048, longitude: 77.1734, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Srinagar', region: 'Jammu & Kashmir', country: 'India', latitude: 34.0837, longitude: 74.7973, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Patna', region: 'Bihar', country: 'India', latitude: 25.5941, longitude: 85.1376, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Bhubaneswar', region: 'Odisha', country: 'India', latitude: 20.2961, longitude: 85.8245, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Puri', region: 'Odisha', country: 'India', latitude: 19.8135, longitude: 85.8312, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Guwahati', region: 'Assam', country: 'India', latitude: 26.1445, longitude: 91.7362, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Bhopal', region: 'Madhya Pradesh', country: 'India', latitude: 23.2599, longitude: 77.4126, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Indore', region: 'Madhya Pradesh', country: 'India', latitude: 22.7196, longitude: 75.8577, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Surat', region: 'Gujarat', country: 'India', latitude: 21.1702, longitude: 72.8311, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Vadodara', region: 'Gujarat', country: 'India', latitude: 22.3072, longitude: 73.1812, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Porbandar', region: 'Gujarat', country: 'India', latitude: 21.6417, longitude: 69.6293, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Nagpur', region: 'Maharashtra', country: 'India', latitude: 21.1458, longitude: 79.0882, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Nashik', region: 'Maharashtra', country: 'India', latitude: 19.9975, longitude: 73.7898, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Panaji', region: 'Goa', country: 'India', latitude: 15.4909, longitude: 73.8278, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Kochi', region: 'Kerala', country: 'India', latitude: 9.9312, longitude: 76.2673, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Thiruvananthapuram', region: 'Kerala', country: 'India', latitude: 8.5241, longitude: 76.9366, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Madurai', region: 'Tamil Nadu', country: 'India', latitude: 9.9252, longitude: 78.1198, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Coimbatore', region: 'Tamil Nadu', country: 'India', latitude: 11.0168, longitude: 76.9558, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Rameswaram', region: 'Tamil Nadu', country: 'India', latitude: 9.2876, longitude: 79.3129, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Tirupati', region: 'Andhra Pradesh', country: 'India', latitude: 13.6288, longitude: 79.4192, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Visakhapatnam', region: 'Andhra Pradesh', country: 'India', latitude: 17.6868, longitude: 83.2185, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Mysuru', region: 'Karnataka', country: 'India', latitude: 12.2958, longitude: 76.6394, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Udupi', region: 'Karnataka', country: 'India', latitude: 13.3409, longitude: 74.7421, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Jodhpur', region: 'Rajasthan', country: 'India', latitude: 26.2389, longitude: 73.0243, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Udaipur', region: 'Rajasthan', country: 'India', latitude: 24.5854, longitude: 73.7125, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Ranchi', region: 'Jharkhand', country: 'India', latitude: 23.3441, longitude: 85.3096, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  { name: 'Raipur', region: 'Chhattisgarh', country: 'India', latitude: 21.2514, longitude: 81.6296, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Kolkata' },
  // Global Cities
  { name: 'London', region: 'United Kingdom', country: 'UK', latitude: 51.5072, longitude: -0.1276, timezoneOffsetMinutes: 0, timezoneName: 'Europe/London' },
  { name: 'New York', region: 'New York', country: 'USA', latitude: 40.7128, longitude: -74.0060, timezoneOffsetMinutes: -300, timezoneName: 'America/New_York' },
  { name: 'San Francisco', region: 'California', country: 'USA', latitude: 37.7749, longitude: -122.4194, timezoneOffsetMinutes: -480, timezoneName: 'America/Los_Angeles' },
  { name: 'Chicago', region: 'Illinois', country: 'USA', latitude: 41.8781, longitude: -87.6298, timezoneOffsetMinutes: -360, timezoneName: 'America/Chicago' },
  { name: 'Toronto', region: 'Ontario', country: 'Canada', latitude: 43.6532, longitude: -79.3832, timezoneOffsetMinutes: -300, timezoneName: 'America/Toronto' },
  { name: 'Dubai', region: 'Dubai', country: 'UAE', latitude: 25.2048, longitude: 55.2708, timezoneOffsetMinutes: 240, timezoneName: 'Asia/Dubai' },
  { name: 'Singapore', region: 'Singapore', country: 'Singapore', latitude: 1.3521, longitude: 103.8198, timezoneOffsetMinutes: 480, timezoneName: 'Asia/Singapore' },
  { name: 'Tokyo', region: 'Tokyo', country: 'Japan', latitude: 35.6762, longitude: 139.6503, timezoneOffsetMinutes: 540, timezoneName: 'Asia/Tokyo' },
  { name: 'Sydney', region: 'NSW', country: 'Australia', latitude: -33.8688, longitude: 151.2093, timezoneOffsetMinutes: 600, timezoneName: 'Australia/Sydney' },
  { name: 'Berlin', region: 'Berlin', country: 'Germany', latitude: 52.5200, longitude: 13.4050, timezoneOffsetMinutes: 60, timezoneName: 'Europe/Berlin' },
  { name: 'Ulm', region: 'Baden-Württemberg', country: 'Germany', latitude: 48.4011, longitude: 9.9876, timezoneOffsetMinutes: 40, timezoneName: 'Europe/Berlin' },
  { name: 'Paris', region: 'Île-de-France', country: 'France', latitude: 48.8566, longitude: 2.3522, timezoneOffsetMinutes: 60, timezoneName: 'Europe/Paris' },
  { name: 'Kathmandu', region: 'Bagmati', country: 'Nepal', latitude: 27.7172, longitude: 85.3240, timezoneOffsetMinutes: 345, timezoneName: 'Asia/Kathmandu' },
  { name: 'Colombo', region: 'Western', country: 'Sri Lanka', latitude: 6.9271, longitude: 79.8612, timezoneOffsetMinutes: 330, timezoneName: 'Asia/Colombo' },
];
