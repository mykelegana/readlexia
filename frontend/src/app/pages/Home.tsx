import { Link } from "react-router-dom";
import {
  Book,
  BookOpen,
  Eye,
  Settings,
  FileText,
  Sparkles,
  Lightbulb,
  Target,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { APP_NAME } from "../../constants/app";

export function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <style>
        {`
          @layer base {
            .home-hero h1,
            .home-hero [role="paragraph"] {
              text-align: center !important;
            }

            .home-header .brand-tagline {
              max-width: 60ch !important;
              text-align: center !important;
            }
          }
        `}
      </style>
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Header */}
        <header className="home-header mb-8 text-center">
          <div className="mb-3 flex items-center justify-center gap-3">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white">
              <BookOpen size={28} aria-hidden="true" />
            </span>
            <span className="whitespace-nowrap text-[clamp(2.25rem,5vw,3.5rem)] font-bold leading-tight text-blue-700">
              {APP_NAME}
            </span>
          </div>
          <p className="brand-tagline mx-auto !max-w-[45ch] text-center text-xl text-gray-800">
            Empowering readers with dyslexia through accessible reading tools
          </p>
        </header>

        {/* Hero Section */}
        <section className="home-hero mb-8 rounded-2xl bg-white p-10 text-left shadow-xl">
          <div className="flex flex-col gap-6">
            <h1 className="text-center text-heading-1 font-bold text-gray-800">
              Read with confidence
            </h1>
            <div
              role="paragraph"
              className="mx-auto max-w-[60ch] text-center text-xl leading-body text-gray-700"
            >
              Our platform provides specialized tools designed for dyslexic
              readers, including cursor-following reading rulers, automatic
              syllable splitting, and customizable accessibility settings.
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Button asChild className="w-full min-w-40 sm:w-auto">
                <Link to="/register">Get Started</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="w-full min-w-40 border-primary bg-white text-primary hover:bg-blue-50 sm:w-auto"
              >
                <Link to="/login">Sign In</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <div className="mb-8 grid auto-rows-fr items-stretch gap-6 md:grid-cols-2 lg:grid-cols-4">
          <div className="flex h-full flex-col items-start rounded-xl bg-white p-8 text-left shadow-lg">
            <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
              <Eye className="text-blue-600" size={32} />
            </div>
            <h3 className="mb-3 text-xl font-semibold text-gray-800">
              Reading Ruler
            </h3>
            <p className="text-base text-gray-700">
              Cursor-following ruler helps you focus on the current line
            </p>
          </div>

          <div className="flex h-full flex-col items-start rounded-xl bg-white p-8 text-left shadow-lg">
            <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <Book className="text-green-600" size={32} />
            </div>
            <h3 className="mb-3 text-xl font-semibold text-gray-800">
              Syllable Splitter
            </h3>
            <p className="text-base text-gray-700">
              Automatic syllable separation for complex words
            </p>
          </div>

          <div className="flex h-full flex-col items-start rounded-xl bg-white p-8 text-left shadow-lg">
            <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-purple-100">
              <Settings className="text-purple-600" size={32} />
            </div>
            <h3 className="mb-3 text-xl font-semibold text-gray-800">
              Custom Settings
            </h3>
            <p className="text-base text-gray-700">
              Adjust fonts, colors, spacing to match your preferences
            </p>
          </div>

          <div className="flex h-full flex-col items-start rounded-xl bg-white p-8 text-left shadow-lg">
            <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-orange-100">
              <FileText className="text-orange-600" size={32} />
            </div>
            <h3 className="mb-3 text-xl font-semibold text-gray-800">
              Document Manager
            </h3>
            <p className="text-base text-gray-700">
              Upload and organize your reading materials
            </p>
          </div>
        </div>

        {/* Exercise Generator Section */}
        <div className="bg-gradient-to-r from-indigo-600 to-blue-600 rounded-2xl shadow-xl p-12 mb-12 text-white">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="inline-flex items-center justify-center w-12 h-12 bg-white/20 rounded-full">
                  <Sparkles size={24} />
                </div>
                <h2 className="text-3xl font-bold">Exercise Generator</h2>
              </div>
              <p className="text-lg text-indigo-50 mb-6">
                Transform any document into interactive learning exercises. Our
                Exercise generator creates comprehension questions,
                fill-in-the-blank activities, and vocabulary exercises tailored
                to your reading level.
              </p>
              <div className="space-y-3 mb-8">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-1">
                    <Lightbulb size={20} className="text-yellow-300" />
                  </div>
                  <div>
                    <p className="font-semibold">Smart Content Analysis</p>
                    <p className="text-sm text-indigo-100">
                      Automatically extract key concepts and generate relevant
                      exercises
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-1">
                    <Target size={20} className="text-green-300" />
                  </div>
                  <div>
                    <p className="font-semibold">Customizable Difficulty</p>
                    <p className="text-sm text-indigo-100">
                      Adjust exercise complexity to match your learning pace
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-white/10 rounded-xl p-8 backdrop-blur-sm border border-white/20">
              <div className="space-y-4">
                <div className="bg-white/20 rounded-lg p-4">
                  <p className="text-sm font-semibold text-yellow-300 mb-2">
                    📝 Upload Document
                  </p>
                  <p className="text-sm text-indigo-50">
                    Upload any PDF, text file, or paste content directly
                  </p>
                </div>
                <div className="bg-white/20 rounded-lg p-4">
                  <p className="text-sm font-semibold text-green-300 mb-2">
                    ⚡ Generate Exercises
                  </p>
                  <p className="text-sm text-indigo-50">
                    Analyzes content and creates personalized exercises
                  </p>
                </div>
                <div className="bg-white/20 rounded-lg p-4">
                  <p className="text-sm font-semibold text-blue-300 mb-2">
                    📊 Practice & Track
                  </p>
                  <p className="text-sm text-indigo-50">
                    Complete exercises and monitor your progress
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Key Features */}
        <div className="bg-white rounded-2xl shadow-xl p-12">
          <h2 className="text-3xl font-bold text-gray-800 mb-8 text-center">
            Features Designed for You
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-3">
                ✓ OpenDyslexic Font
              </h3>
              <p className="text-gray-600 mb-4">
                Specially designed font that helps prevent letter confusion
              </p>
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-3">
                ✓ High Contrast Themes
              </h3>
              <p className="text-gray-600 mb-4">
                Multiple color schemes to reduce eye strain
              </p>
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-3">
                ✓ Adjustable Spacing
              </h3>
              <p className="text-gray-600 mb-4">
                Control line and letter spacing for optimal readability
              </p>
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-3">
                ✓ Personalized Profiles
              </h3>
              <p className="text-gray-600 mb-4">
                Save your preferences and access them anywhere
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
