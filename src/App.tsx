import React, { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { 
  Upload, 
  FileText, 
  Youtube, 
  BookOpen, 
  ChevronRight, 
  Loader2, 
  CheckCircle2,
  ExternalLink,
  GraduationCap
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { analyzeSyllabusImage, getResourcesForTopic } from "./services/geminiService";

interface Resource {
  title: string;
  url: string;
  channel?: string;
  source?: string;
}

interface Topic {
  title: string;
  description: string;
  searchQueries: string[];
  resources?: {
    videos: Resource[];
    articles: Resource[];
  };
}

interface SyllabusData {
  subject: string;
  topics: Topic[];
}

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64String = (reader.result as string).split(",")[1];
      resolve(base64String);
    };
    reader.onerror = (error) => reject(error);
  });
};

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [syllabusData, setSyllabusData] = useState<SyllabusData | null>(null);
  const [fetchingResources, setFetchingResources] = useState<Record<number, boolean>>({});

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const selectedFile = acceptedFiles[0];
    setFile(selectedFile);
    setPreview(URL.createObjectURL(selectedFile));
    setSyllabusData(null);
    // Automatically trigger analysis
    analyzeSyllabus(selectedFile);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 
      "image/*": [],
      "application/pdf": [".pdf"]
    },
    multiple: false,
  } as any);

  const analyzeSyllabus = async (fileToAnalyze?: File) => {
    const targetFile = fileToAnalyze || file;
    if (!targetFile) return;

    setLoading(true);
    try {
      const base64Data = await fileToBase64(targetFile);
      const data = await analyzeSyllabusImage(base64Data, targetFile.type);
      
      setSyllabusData(data);
      
      // Automatically fetch resources for all topics
      if (data.topics) {
        fetchAllResources(data.topics, data);
      }
    } catch (error: any) {
      console.error("Analysis failed:", error);
      alert(`Analysis failed: ${error.message || "Unknown error"}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllResources = async (topics: Topic[], currentSyllabus: SyllabusData) => {
    topics.forEach((_, idx) => {
      fetchResourcesForTopic(idx, currentSyllabus);
    });
  };

  const fetchResourcesForTopic = async (topicIndex: number, currentSyllabus?: SyllabusData) => {
    const activeSyllabus = currentSyllabus || syllabusData;
    if (!activeSyllabus) return;
    
    const topic = activeSyllabus.topics[topicIndex];
    if (topic.resources) return;

    setFetchingResources(prev => ({ ...prev, [topicIndex]: true }));

    try {
      const resources = await getResourcesForTopic(topic.title, topic.searchQueries);
      
      setSyllabusData(prev => {
        if (!prev) return null;
        const newTopics = [...prev.topics];
        newTopics[topicIndex] = { ...newTopics[topicIndex], resources };
        return { ...prev, topics: newTopics };
      });
    } catch (error) {
      console.error("Failed to fetch resources:", error);
    } finally {
      setFetchingResources(prev => ({ ...prev, [topicIndex]: false }));
    }
  };


  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans selection:bg-emerald-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
              <GraduationCap className="text-white w-5 h-5" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight">Syllabus AI</h1>
          </div>
          <div className="text-sm text-gray-500 font-medium">
            Smart Resource Curator
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        {/* Hero Section */}
        <section className="mb-16 text-center">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold mb-4 tracking-tight"
          >
            Your syllabus, <br />
            <span className="text-emerald-600">fully decoded.</span>
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-lg text-gray-600 max-w-2xl mx-auto"
          >
            Just drop your syllabus screenshot. We'll automatically extract topics 
            and find the best learning resources from across the web.
          </motion.p>
        </section>

        {/* Upload Area */}
        <motion.div 
          layout
          className={`max-w-2xl mx-auto transition-all duration-500 ${syllabusData ? 'mb-12' : ''}`}
        >
          <div 
            {...getRootProps()} 
            className={`
              relative border-2 border-dashed rounded-3xl p-12 text-center transition-all cursor-pointer
              ${isDragActive ? 'border-emerald-500 bg-emerald-50/50' : 'border-gray-300 hover:border-emerald-400 bg-white shadow-sm'}
              ${loading ? 'opacity-50 pointer-events-none' : ''}
            `}
          >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center">
                {loading ? (
                  <Loader2 className="text-emerald-600 w-8 h-8 animate-spin" />
                ) : (
                  <Upload className="text-emerald-600 w-8 h-8" />
                )}
              </div>
              <div>
                <p className="text-lg font-medium">
                  {loading ? "Analyzing your syllabus..." : file ? file.name : "Drop your syllabus screenshot here"}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  {loading ? "Extracting topics and finding resources..." : "PNG, JPG or JPEG up to 10MB"}
                </p>
              </div>
            </div>

            {preview && !syllabusData && (
              <div className="mt-8 relative group">
                {file?.type === "application/pdf" ? (
                  <div className="max-h-64 mx-auto rounded-xl shadow-lg border border-gray-200 bg-gray-50 p-12 flex flex-col items-center justify-center gap-4">
                    <BookOpen className="w-16 h-16 text-emerald-600" />
                    <p className="font-medium text-gray-600">Syllabus PDF Ready</p>
                  </div>
                ) : (
                  <img 
                    src={preview} 
                    alt="Preview" 
                    className="max-h-64 mx-auto rounded-xl shadow-lg border border-gray-200"
                  />
                )}
              </div>
            )}
          </div>
        </motion.div>

        {/* Results Area */}
        <AnimatePresence>
          {syllabusData && (
            <motion.div 
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between border-b border-gray-200 pb-6">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">Subject Identified</span>
                  <h3 className="text-3xl font-bold mt-1">{syllabusData.subject}</h3>
                </div>
                <button 
                  onClick={() => {
                    setSyllabusData(null);
                    setFile(null);
                    setPreview(null);
                  }}
                  className="text-sm font-medium text-gray-500 hover:text-emerald-600 transition-colors"
                >
                  Upload New Syllabus
                </button>
              </div>

              <div className="grid gap-6">
                {syllabusData.topics.map((topic: Topic, idx: number) => (
                  <TopicCard 
                    key={idx} 
                    topic={topic} 
                    isFetching={!!fetchingResources[idx]}
                    onFetch={() => fetchResourcesForTopic(idx)}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function TopicCard({ topic, isFetching, onFetch }: { topic: Topic, isFetching: boolean, onFetch: () => void, key?: any }) {
  const [isOpen, setIsOpen] = useState(true); // Open by default for immediate value

  const handleToggle = () => {
    if (!isOpen && !topic.resources) {
      onFetch();
    }
    setIsOpen(!isOpen);
  };

  return (
    <div className="bg-white border border-gray-200 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      <button 
        onClick={handleToggle}
        className="w-full text-left p-6 md:p-8 flex items-start justify-between group"
      >
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <h4 className="text-xl font-bold group-hover:text-emerald-600 transition-colors">{topic.title}</h4>
            {isFetching ? (
              <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full animate-pulse">
                <Loader2 className="w-3 h-3 animate-spin" />
                Fetching Resources
              </span>
            ) : topic.resources ? (
              <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3" />
                Resources Ready
              </span>
            ) : null}
          </div>
          <p className="text-gray-600 mt-2 text-sm leading-relaxed max-w-3xl">
            {topic.description}
          </p>
          <div className="flex flex-wrap gap-2 mt-4">
            {topic.searchQueries.slice(0, 2).map((q, i) => (
              <span key={i} className="text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-500 px-2 py-1 rounded-md">
                {q}
              </span>
            ))}
          </div>
        </div>
        <div className={`mt-1 transition-transform duration-300 ${isOpen ? 'rotate-90' : ''}`}>
          <ChevronRight className="text-gray-400 w-6 h-6" />
        </div>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-gray-100 bg-gray-50/50"
          >
            <div className="p-6 md:p-8">
              {isFetching ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
                  <p className="text-sm font-medium text-gray-500">Curating resources for you...</p>
                </div>
              ) : topic.resources ? (
                <div className="grid md:grid-cols-2 gap-8">
                  {/* Videos */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-red-600">
                      <Youtube className="w-5 h-5" />
                      <h5 className="font-bold text-sm uppercase tracking-wider">Top Video Lessons</h5>
                    </div>
                    <div className="space-y-3">
                      {topic.resources.videos.map((video, i) => (
                        <a 
                          key={i}
                          href={video.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block p-4 bg-white border border-gray-200 rounded-2xl hover:border-emerald-300 hover:shadow-sm transition-all group"
                        >
                          <div className="flex justify-between items-start gap-3">
                            <div>
                              <p className="font-semibold text-sm line-clamp-2 group-hover:text-emerald-600 transition-colors">
                                {video.title}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">{video.channel}</p>
                            </div>
                            <ExternalLink className="w-4 h-4 text-gray-300 group-hover:text-emerald-400 shrink-0" />
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>

                  {/* Articles */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-emerald-600">
                      <BookOpen className="w-5 h-5" />
                      <h5 className="font-bold text-sm uppercase tracking-wider">Readings & Docs</h5>
                    </div>
                    <div className="space-y-3">
                      {topic.resources.articles.map((article, i) => (
                        <a 
                          key={i}
                          href={article.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block p-4 bg-white border border-gray-200 rounded-2xl hover:border-emerald-300 hover:shadow-sm transition-all group"
                        >
                          <div className="flex justify-between items-start gap-3">
                            <div>
                              <p className="font-semibold text-sm line-clamp-2 group-hover:text-emerald-600 transition-colors">
                                {article.title}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">{article.source}</p>
                            </div>
                            <ExternalLink className="w-4 h-4 text-gray-300 group-hover:text-emerald-400 shrink-0" />
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <button 
                    onClick={onFetch}
                    className="text-emerald-600 font-semibold hover:underline"
                  >
                    Load Resources
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

