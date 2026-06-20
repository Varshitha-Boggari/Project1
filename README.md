# Farm2Home 🌱

Fresh organic produce delivered directly from local farmers to your doorstep.

## About

Farm2Home is a modern e-commerce platform that connects customers directly with local farmers, eliminating middlemen and ensuring the freshest produce reaches your table.

## Features

- 🥬 **Fresh Produce** - Vegetables, fruits, dairy, and grains
- 🚚 **Direct Delivery** - Same-day and scheduled delivery options
- 👨‍🌾 **Meet Your Farmers** - Connect with verified local farmers
- 🌿 **Organic Options** - Certified organic produce available
- 📱 **Mobile First** - Responsive design for all devices
- ♿ **Accessible** - Dark mode, font scaling, reduced motion support

## Tech Stack

- **Framework**: React 18 + TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui (Radix)
- **Animations**: Framer Motion
- **State**: React Context + TanStack Query
- **Routing**: React Router DOM

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/farm2home.git

# Navigate to project directory
cd farm2home

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:8080`

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |
| `npm run test` | Run tests |

## Project Structure

```
src/
├── components/     # Reusable UI components
│   ├── home/      # Homepage sections
│   ├── layout/    # Layout components
│   └── ui/        # Base UI primitives
├── contexts/      # React Context providers
├── hooks/         # Custom React hooks
├── lib/           # Utility functions
├── pages/         # Route page components
└── assets/        # Static assets
```

## Deployment

Build the production bundle:

```bash
npm run build
```

The output will be in the `dist` folder, ready for deployment to any static hosting service.

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License.

---

Made with 💚 for local farmers and fresh food enthusiasts.
