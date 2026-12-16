import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

const ReportContext = createContext(null);

export function ReportProvider({ children }) {
  const [uploads, setUploads] = useState([]);
  const [selectedUpload, setSelectedUpload] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function refreshReports() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/uploads/list/",
        { credentials: "include" }
      );

      if (!response.ok) {
        throw new Error("Failed to retrieve reports.");
      }

      const data = await response.json();
      setUploads(data);

      setSelectedUpload((previous) => {
        if (data.some((report) => String(report.id) === previous)) {
          return previous;
        }

        return data.length > 0 ? String(data[0].id) : "";
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshReports();
  }, []);

  return (
    <ReportContext.Provider
      value={{
        uploads,
        selectedUpload,
        setSelectedUpload,
        refreshReports,
        loading,
        error
      }}
    >
      {children}
    </ReportContext.Provider>
  );
}

export function useReports() {
  const context = useContext(ReportContext);

  if (!context) {
    throw new Error("useReports must be used inside ReportProvider");
  }

  return context;
}