// Currency intelligence & live INR <-> USD conversion utilities

export const DEFAULT_USD_TO_INR = 85.0;

const INDIAN_PLACE_KEYWORDS = [
  'india', 'delhi', 'new delhi', 'mumbai', 'bombay', 'bangalore', 'bengaluru',
  'kolkata', 'calcutta', 'chennai', 'madras', 'hyderabad', 'pune', 'jaipur',
  'udaipur', 'jodhpur', 'jaisalmer', 'bikaner', 'pushkar', 'mount abu', 'ajmer',
  'goa', 'panaji', 'manali', 'shimla', 'kullu', 'dharamshala', 'mcleod ganj',
  'mcleodganj', 'dalhousie', 'kasol', 'spiti', 'kinnaur', 'leh', 'ladakh',
  'kashmir', 'srinagar', 'gulmarg', 'pahalgam', 'sonamarg', 'jammu', 'katra',
  'vaishno devi', 'amritsar', 'chandigarh', 'rishikesh', 'haridwar', 'dehradun',
  'mussoorie', 'nainital', 'corbett', 'auli', 'kedarnath', 'badrinath', 'gangotri',
  'yamunotri', 'varanasi', 'banaras', 'kashi', 'prayagraj', 'allahabad', 'ayodhya',
  'agra', 'lucknow', 'kanpur', 'vrindavan', 'mathura', 'gokul', 'barsana', 'govardhan',
  'kerala', 'kochi', 'cochin', 'munnar', 'alleppey', 'alappuzha', 'thekkady', 'kovalam',
  'varkala', 'wayanad', 'trivandrum', 'thiruvananthapuram', 'mysore', 'mysuru', 'coorg',
  'kodagu', 'chikmagalur', 'hampi', 'gokarna', 'udupi', 'mangalore', 'ooty',
  'kodaikanal', 'pondicherry', 'puducherry', 'mahabalipuram', 'madurai', 'rameswaram',
  'kanyakumari', 'darjeeling', 'kalimpong', 'gangtok', 'sikkim', 'lachung',
  'pelling', 'guwahati', 'shillong', 'cherrapunji', 'dawki', 'kaziranga', 'tawang',
  'arunachal', 'meghalaya', 'assam', 'nagaland', 'manipur', 'mizoram', 'tripura',
  'puri', 'konark', 'bhubaneswar', 'chilika', 'khajuraho', 'orchha', 'bhopal',
  'indore', 'ujjain', 'omkareshwar', 'pachmarhi', 'jabalpur', 'gwalior', 'sanchi',
  'ahmedabad', 'vadodara', 'surat', 'rajkot', 'dwarka', 'somnath', 'gir', 'kutch',
  'rann of kutch', 'statue of unity', 'mahabaleshwar', 'panchgani', 'lonavala',
  'khandala', 'matheran', 'nashik', 'shirdi', 'aurangabad', 'ajanta', 'ellora',
  'alibaug', 'tarkarli', 'ratnagiri', 'tirupati', 'visakhapatnam', 'vizag', 'araku',
  'andaman', 'port blair', 'havelock', 'neil island', 'lakshadweep', 'diu', 'daman',
  'ranthambore', 'bharatpur', 'chittorgarh', 'kumbhalgarh', 'rajasthan', 'himachal',
  'uttarakhand', 'uttar pradesh', 'maharashtra', 'karnataka', 'tamil nadu', 'gujarat',
  'punjab', 'haryana', 'bihar', 'jharkhand', 'chhattisgarh', 'telangana', 'andhra'
];

/**
 * Checks if a city/place string is located in India.
 */
export function isIndianPlace(placeText = '') {
  const lower = String(placeText).toLowerCase().trim();
  if (!lower) return true; // Default local fallback for Indian origin
  return INDIAN_PLACE_KEYWORDS.some((kw) => {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[\\s,.-])${escaped}($|[\\s,.-])`, 'i');
    return regex.test(lower);
  });
}

/**
 * Enforces:
 * - Indian trips -> 'INR'
 * - International trips -> 'USD'
 */
export function resolveTripCurrency({ planningMode = 'scout', tripScope = 'domestic', destination = '', origin = '' }) {
  if (destination && destination.trim()) {
    return isIndianPlace(destination) ? 'INR' : 'USD';
  }
  if (planningMode === 'scout') {
    if (tripScope === 'domestic') {
      return isIndianPlace(origin || 'India') ? 'INR' : 'USD';
    }
    return 'USD';
  }
  return 'INR';
}

export function getCurrencySymbol(currency) {
  return currency === 'INR' ? '₹' : '$';
}

export function formatMoney(amount, currency = 'INR') {
  const num = Number(amount);
  if (Number.isNaN(num)) return `${getCurrencySymbol(currency)}0`;
  if (currency === 'INR') {
    return `₹${Math.round(num).toLocaleString('en-IN')}`;
  }
  return `$${num % 1 === 0 ? num.toLocaleString('en-US') : num.toFixed(2)}`;
}

/**
 * Returns formatted INR equivalent string (e.g. "≈ ₹85,000 INR") when currency is USD,
 * or null when already INR.
 */
export function getInrConversionLabel(amount, currency = 'INR', usdToInr = DEFAULT_USD_TO_INR) {
  if (currency !== 'USD') return null;
  const num = Number(amount);
  if (Number.isNaN(num) || num <= 0) return null;
  const inr = Math.round(num * (Number(usdToInr) || DEFAULT_USD_TO_INR));
  return `≈ ₹${inr.toLocaleString('en-IN')} INR`;
}

export function convertAmount(amount, fromCurrency, toCurrency, usdToInr = DEFAULT_USD_TO_INR) {
  const num = Number(amount) || 0;
  if (fromCurrency === toCurrency) return num;
  const rate = Number(usdToInr) || DEFAULT_USD_TO_INR;
  if (fromCurrency === 'INR' && toCurrency === 'USD') {
    return Math.max(10, Math.round(num / rate));
  }
  if (fromCurrency === 'USD' && toCurrency === 'INR') {
    return Math.max(100, Math.round((num * rate) / 100) * 100);
  }
  return num;
}
