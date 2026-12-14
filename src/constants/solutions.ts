/** Problem-led shopping: each solution is a filtered view across categories. */
export const SOLUTIONS = [
  { slug: 'automated-irrigation', title: 'Automated Irrigation', text: 'Schedule zones, control valves and pause watering when it rains.', image: '/images/photos/drip-emitter.jpg', categories: ['smart-irrigation'], tint: 'from-blue-50 to-sky-100' },
  { slug: 'soil-health-monitoring', title: 'Soil Health Monitoring', text: 'Follow moisture, pH, EC and temperature where the roots are.', image: '/images/photos/drip-line.jpg', categories: ['soil-moisture-sensors', 'soil-health-monitoring'], tint: 'from-lime-50 to-amber-100' },
  { slug: 'farm-weather-monitoring', title: 'Farm Weather Monitoring', text: 'Know rainfall, wind and humidity on your own land.', image: '/images/photos/fields-hero.jpg', categories: ['weather-monitoring'], tint: 'from-sky-50 to-indigo-100' },
  { slug: 'remote-motor-control', title: 'Remote Motor Control', text: 'Run borewell and open-well pumps from your phone.', image: '/images/banners/motor.svg', categories: ['motor-pump-controllers'], tint: 'from-emerald-50 to-green-100' },
  { slug: 'water-conservation', title: 'Water Conservation', text: 'Avoid overflow and over-watering with level-aware control.', image: '/images/photos/paddy-grid.jpg', categories: ['water-level-monitoring', 'smart-irrigation'], tint: 'from-cyan-50 to-teal-100' },
  { slug: 'greenhouse-automation', title: 'Greenhouse Automation', text: 'Fans, foggers and alerts that respond to the climate inside.', image: '/images/banners/greenhouse.svg', categories: ['greenhouse-automation'], tint: 'from-teal-50 to-emerald-100' },
] as const
