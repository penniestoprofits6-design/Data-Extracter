
import React, { useState, useCallback, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { Hero } from './components/Hero.tsx';
import { Testimonials } from './components/Testimonials.tsx';
import { FAQ } from './components/FAQ.tsx';
import { Footer } from './components/Footer.tsx';
import { FileUpload } from './components/FileUpload.tsx';
import { DataTable } from './components/DataTable.tsx';
import { Header } from './components/Header.tsx';
import { SheetSelector } from './components/SheetSelector.tsx';
import { ApiKeySetup } from './components/ApiKeySetup.tsx';
import { ContactUs } from './components/ContactUs.tsx';
import { PrivacyPolicy } from './components/PrivacyPolicy.tsx';
import { TermsAndConditions } from './components/TermsAndConditions.tsx';
import { SpinnerIcon, CheckCircleIcon, GoogleIcon } from './components/Icons.tsx';
import { Key } from 'lucide-react';
import { extractDataFromFile } from './services/geminiService.ts';
import * as sheetService from './services/googleSheetsService.ts';
import { AppState, ExtractedData, GoogleSheet } from './types.ts';

const MainApp: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.LANDING);
  const [file, setFile] = useState<File | null>(null);
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showApiSetup, setShowApiSetup] = useState(false);
  
  // Google Sheets state
  const [isGapiLoading, setIsGapiLoading] = useState<boolean>(true);
  const [isSignedIn, setIsSignedIn] = useState<boolean>(false);
  const [sheets, setSheets] = useState<GoogleSheet[]>([]);
  const [selectedSheetId, setSelectedSheetId] = useState<string>('');
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const updateSigninStatus = useCallback(async (signedIn: boolean) => {
    setIsSignedIn(signedIn);
    if (signedIn) {
      try {
        const sheetList = await sheetService.listSheets();
        setSheets(sheetList);
      } catch (err) {
        console.error("Failed to list sheets after sign-in", err);
        setError("Could not retrieve your Google Sheets list.");
      }
    } else {
      // Clear sheet-related state on sign out
      setSheets([]);
      setSelectedSheetId('');
    }
  }, []);

  useEffect(() => {
    sheetService.initClient(updateSigninStatus)
      .then(() => setIsGapiLoading(false))
      .catch(err => {
          console.error("GAPI initialization failed", err);
          const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
          setError(errorMessage);
          setIsGapiLoading(false);
      });
  }, [updateSigninStatus]);

  const handleFileSelect = useCallback(async (selectedFile: File) => {
    setFile(selectedFile);
    setAppState(AppState.PROCESSING);
    setError(null);
    setExtractedData(null);

    try {
      const data = await extractDataFromFile(selectedFile);
      if (data && data.length > 0) {
        setExtractedData(data);
        setAppState(AppState.PREVIEW);
      } else {
        setError('Could not extract any structured data. Please try a different file or check the file content.');
        setAppState(AppState.UPLOAD);
      }
    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(`Failed to process the file. ${errorMessage}`);
      setAppState(AppState.UPLOAD);
    }
  }, []);
  
  const handleDataUpdate = useCallback((newData: ExtractedData) => {
    setExtractedData(newData);
  }, []);

  const handleStartOver = () => {
    setFile(null);
    setExtractedData(null);
    setError(null);
    setSelectedSheetId('');
    setIsExporting(false);
    setAppState(AppState.UPLOAD);
  };
  
  const handleSignIn = async () => {
    try {
      await sheetService.signIn();
      // The listener set in initClient will call updateSigninStatus automatically.
    } catch (error: any) {
      if (error.error === 'popup_closed_by_user') {
        console.info('Sign-in popup closed by user.');
        return;
      }
      console.error("Sign in failed", error);
      const errorMessage = error.message || "Failed to sign in with Google. Please try again.";
      setError(errorMessage);
    }
  };

  const handleSignOut = async () => {
    try {
        await sheetService.signOut();
        // The listener will handle state updates.
    } catch(error) {
        console.error("Sign out failed", error);
        setError("An error occurred during sign out.");
    }
  };

  const handleCreateSheet = async (title: string) => {
    try {
        const newSheet = await sheetService.createSheet(title);
        if (newSheet) {
            setSelectedSheetId(newSheet.id);
            // Refresh the list to get the latest, including the new one
            const sheetList = await sheetService.listSheets();
            setSheets(sheetList);
            return newSheet;
        }
    } catch (error) {
        console.error("Failed to create sheet", error);
        setError("Could not create new Google Sheet.");
    }
  };

  const handleExport = async () => {
    if (!selectedSheetId || !extractedData) {
        setError("Please select a sheet to export to.");
        return;
    }
    setIsExporting(true);
    setError(null);
    try {
        await sheetService.exportToSheet(selectedSheetId, extractedData);
        setAppState(AppState.EXPORTED);
    } catch (error) {
        console.error("Export failed", error);
        setError("An error occurred while exporting data.");
    } finally {
        setIsExporting(false);
    }
  };

  const handleApiSetupComplete = () => {
    setShowApiSetup(false);
    // Refresh the page or reinitialize services
    window.location.reload();
  };

  const renderContent = () => {
    if (showApiSetup) {
      return <ApiKeySetup onComplete={handleApiSetupComplete} />;
    }

    switch (appState) {
      case AppState.LANDING:
        return (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            <Hero onGetStarted={() => setAppState(AppState.UPLOAD)} />
            <Testimonials />
            <FAQ />
          </motion.div>
        );
      case AppState.UPLOAD:
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <FileUpload onFileSelect={handleFileSelect} error={error} />
          </motion.div>
        );
      case AppState.PROCESSING:
        return (
          <motion.div 
            className="text-center p-10 flex flex-col items-center justify-center min-h-96"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <div className="relative">
              <SpinnerIcon className="w-16 h-16 text-blue-600 dark:text-blue-500 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-8 h-8 bg-white dark:bg-gray-800 rounded-full"></div>
              </div>
            </div>
            <p className="text-xl font-semibold text-gray-700 dark:text-gray-300 mt-6">
              Analyzing your document
            </p>
            <p className="text-gray-500 dark:text-gray-400 mt-2 loading-dots">
              {file?.name}
            </p>
            <div className="mt-4 text-sm text-gray-400">
              This may take a few moments depending on file size
            </div>
          </motion.div>
        );
      case AppState.PREVIEW:
      case AppState.EXPORTED:
        return (
          <motion.div 
            className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
             {appState === AppState.EXPORTED && (
              <motion.div 
                className="bg-green-100 dark:bg-green-900/30 border-l-4 border-green-500 text-green-700 dark:text-green-300 p-4 rounded-md mb-6"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3 }}
                role="alert"
              >
                <div className="flex items-center">
                  <CheckCircleIcon className="h-6 w-6 text-green-500 mr-3 flex-shrink-0"/>
                  <div>
                    <p className="font-bold">Success!</p>
                    <p className="text-sm">Data has been exported to your Google Sheet.</p>
                  </div>
                </div>
              </motion.div>
            )}
            <div className="card">
              <div className="p-6">
                <div className="flex flex-col md:flex-row justify-between md:items-center mb-6 gap-4">
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                      Extracted Data Preview
                    </h2>
                    <p className="text-gray-500 dark:text-gray-400">
                      Review, edit, and export your data.
                    </p>
                  </div>
                                   <div className="flex items-center gap-2">
                   <button
                     onClick={() => setShowApiSetup(true)}
                     className="btn-secondary text-sm flex items-center gap-2"
                   >
                     <GoogleIcon className="w-4 h-4" />
                     Setup API Keys
                   </button>
                   <button
                     onClick={() => window.location.href = '/api-keys'}
                     className="btn-secondary text-sm flex items-center gap-2"
                   >
                     <Key className="w-4 h-4" />
                     Manage Keys
                   </button>
                    {!isSignedIn && (
                        <button 
                          onClick={handleSignIn} 
                          disabled={isGapiLoading} 
                          className="btn-primary flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isGapiLoading ? (
                              <SpinnerIcon className="w-5 h-5 animate-spin"/>
                            ) : (
                              <GoogleIcon className="w-5 h-5"/>
                            )}
                            Connect Google Sheets
                        </button>
                    )}
                  </div>
                </div>
                
                {isSignedIn && (
                  <motion.div 
                    className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-6 border border-gray-200 dark:border-gray-600"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                      <SheetSelector 
                          sheets={sheets}
                          selectedSheetId={selectedSheetId}
                          onSelectSheet={setSelectedSheetId}
                          onCreateSheet={handleCreateSheet}
                          onSignOut={handleSignOut}
                      />
                       <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-600 flex justify-end">
                          <button 
                              onClick={handleExport} 
                              disabled={!selectedSheetId || isExporting || appState === AppState.EXPORTED} 
                              className="btn-success disabled:bg-green-400 disabled:cursor-not-allowed flex items-center gap-2"
                          >
                              {isExporting && <SpinnerIcon className="w-5 h-5 animate-spin" />}
                              {appState === AppState.EXPORTED ? 'Exported!' : 'Export to Sheet'}
                          </button>
                       </div>
                  </motion.div>
                )}

                {extractedData && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.1 }}
                  >
                    <DataTable data={extractedData} onUpdate={handleDataUpdate} />
                  </motion.div>
                )}
              </div>
            </div>
             {error && (
                <motion.div 
                  className="mt-4 text-center bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-600 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  role="alert"
                >
                    <span className="block sm:inline">{error}</span>
                </motion.div>
            )}
            <div className="text-center mt-8">
               <button 
                 onClick={handleStartOver} 
                 className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
               >
                  {appState === AppState.EXPORTED ? 'Process Another File' : 'Start with a new file'}
               </button>
            </div>
          </motion.div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      <Header />
      <main className="flex-grow">
        <AnimatePresence mode="wait">
          {renderContent()}
        </AnimatePresence>
      </main>
      <Footer />
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: 'var(--toast-bg)',
            color: 'var(--toast-color)',
          },
        }}
      />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <Router>
      <Routes>
                         <Route path="/" element={<MainApp />} />
                 <Route path="/contact" element={<ContactUs />} />
                 <Route path="/privacy" element={<PrivacyPolicy />} />
                 <Route path="/terms" element={<TermsAndConditions />} />
                 <Route path="/api-keys" element={<ApiKeySetup onComplete={() => window.history.back()} />} />
      </Routes>
    </Router>
  );
};

export default App;