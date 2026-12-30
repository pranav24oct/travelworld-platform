function generateItinerary({
  origin = 'Delhi',
  destination,
  startDate,
  returnDate,
  travellers = 2,
  category = 'Balanced',
  budgetTier = 'Standard',
  transport = 'Flight',
  accommodation = '3-4 Star Hotel',
}) {
  const days = computeDays(startDate, returnDate, destination.recommendedDuration);
  const pax = Math.max(1, Math.min(50, Number(travellers) || 2));

  const dailyRateMap = destination.estimatedDailyBudgetINR || { budget: 2800, standard: 6000, luxury: 15000 };
  const tierKey = String(budgetTier).toLowerCase() === 'luxury' ? 'luxury' : String(budgetTier).toLowerCase() === 'budget' ? 'budget' : 'standard';
  const baseDailyPerPerson = dailyRateMap[tierKey] || 5500;

  const transportFactor = {
    Flight: destination.region === 'International' ? 32000 : 7500,
    Train: destination.region === 'International' ? 28000 : 2800,
    Bus: destination.region === 'International' ? 26000 : 1800,
    'Private Cab': destination.region === 'International' ? 30000 : 6200,
    'Self Drive': destination.region === 'International' ? 29000 : 4800,
  };
  const transportPerPerson = transportFactor[transport] || (destination.region === 'International' ? 30000 : 6000);

  const accommodationMultiplier = {
    'Hostel / Homestay': 0.72,
    '3-4 Star Hotel': 1,
    'Boutique Resort': 1.38,
    'Luxury 5-Star': 1.95,
  };
  const accMult = accommodationMultiplier[accommodation] || 1;

  const stayPerPerson = Math.round(baseDailyPerPerson * 0.48 * accMult * Math.max(1, days - 1));
  const foodPerPerson = Math.round(baseDailyPerPerson * 0.22 * days);
  const sightseeingPerPerson = Math.round(baseDailyPerPerson * 0.16 * days);
  const activitiesPerPerson = Math.round(baseDailyPerPerson * 0.14 * days);
  const miscPerPerson = Math.round((transportPerPerson + stayPerPerson + foodPerPerson) * 0.06);

  const totalPerPersonINR =
    transportPerPerson + stayPerPerson + foodPerPerson + sightseeingPerPerson + activitiesPerPerson + miscPerPerson;
  const totalGroupINR = totalPerPersonINR * pax;

  const attractions = destination.attractions || [];
  const hiddenGems = destination.hiddenGems || [];
  const activities = destination.activities || [];
  const nearby = destination.nearbyAttractions || [];

  const itinerary = [];
  for (let d = 1; d <= days; d += 1) {
    if (d === 1) {
      itinerary.push({
        day: d,
        title: `Arrival in ${destination.name} & Local Orientation`,
        morning: `Depart from ${origin} via ${transport}. Transfer to your ${accommodation} and refresh.`,
        afternoon: attractions[0]
          ? `Explore ${attractions[0]} at a relaxed pace and soak in the atmosphere.`
          : `Take an orientation stroll around the central district.`,
        evening: `Welcome dinner featuring local cuisine (${destination.foodAndCulture ? destination.foodAndCulture.split('.')[0] : 'regional specialties'}).`,
        stay: accommodation,
        estimatedDayCostINR: Math.round(baseDailyPerPerson * 0.85),
      });
    } else if (d === days) {
      itinerary.push({
        day: d,
        title: `Souvenirs, Café Morning & Departure`,
        morning: `Leisurely breakfast and last-minute stroll through local artisan markets.`,
        afternoon: hiddenGems[0]
          ? `Quick revisit or photo stop near ${hiddenGems[0]} before checkout.`
          : `Check out and pick up authentic local souvenirs.`,
        evening: `Return transfer toward ${origin} via ${transport}.`,
        stay: 'Departure',
        estimatedDayCostINR: Math.round(baseDailyPerPerson * 0.55),
      });
    } else {
      const idx = d - 2;
      const mainSpot = attractions[(idx + 1) % Math.max(1, attractions.length)] || `${destination.name} Landmark`;
      const gemSpot = hiddenGems[idx % Math.max(1, hiddenGems.length)] || nearby[idx % Math.max(1, nearby.length)] || 'Quiet local viewpoint';
      const act = activities[idx % Math.max(1, activities.length)] || `${category} sightseeing experience`;
      itinerary.push({
        day: d,
        title: `${mainSpot} & ${category} Discovery`,
        morning: `Visit ${mainSpot} early to beat crowds and enjoy great lighting.`,
        afternoon: `Head out for ${act}. Enjoy lunch at a local favorite nearby.`,
        evening: `Unwind at ${gemSpot} (hidden gem) followed by sunset views and local dining.`,
        stay: accommodation,
        estimatedDayCostINR: Math.round(baseDailyPerPerson * accMult),
      });
    }
  }

  return {
    summary: {
      origin,
      destinationName: destination.name,
      destinationSlug: destination.slug,
      country: destination.country,
      region: destination.region,
      startDate: startDate || null,
      returnDate: returnDate || null,
      days,
      nights: Math.max(0, days - 1),
      travellers: pax,
      category,
      budgetTier,
      transport,
      accommodation,
      bestTimeToVisit: destination.bestSeason,
    },
    itinerary,
    highlights: {
      famousAttractions: attractions,
      hiddenGems,
      localExperiences: activities,
      nearbyAttractions: nearby,
      foodAndCulture: destination.foodAndCulture,
      travelTips: destination.travelTips,
      safetyInfo: destination.safetyInfo,
    },
    estimatedCost: {
      isEstimate: true,
      currency: 'INR',
      label: 'Estimated budget based on seasonal averages — verify live fares before booking.',
      breakdownPerPerson: {
        transportation: transportPerPerson,
        accommodation: stayPerPerson,
        food: foodPerPerson,
        sightseeing: sightseeingPerPerson,
        activities: activitiesPerPerson,
        miscAndBuffer: miscPerPerson,
      },
      perPersonTotalINR: totalPerPersonINR,
      groupTotalINR: totalGroupINR,
      budgetAlternatives: [
        transport === 'Flight'
          ? 'Switching to Train or advance-booked economy flights can lower transport costs by 25–45%.'
          : 'Booking round-trip group tickets together unlocks typical 8–12% savings.',
        accommodation === 'Luxury 5-Star' || accommodation === 'Boutique Resort'
          ? 'Choosing a highly rated 3-star hotel or verified homestay saves roughly 30–50% on stays.'
          : 'Traveling shoulder-season (just outside peak holidays) typically cuts lodging by 20%.',
        'Combining public local passes with pre-booked combo attraction tickets lowers sightseeing costs.',
      ],
    },
  };
}

function computeDays(startDate, returnDate, recommendedDuration) {
  if (startDate && returnDate) {
    const start = new Date(startDate);
    const end = new Date(returnDate);
    const diff = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
    if (Number.isFinite(diff) && diff >= 2 && diff <= 15) return diff;
  }
  const match = String(recommendedDuration || '').match(/(\d+)/);
  if (match) {
    const parsed = Number(match[1]);
    if (parsed >= 2 && parsed <= 12) return parsed;
  }
  return 5;
}

module.exports = { generateItinerary };
