import { useEffect } from "react";
import { FileGrid } from "@/components/FileGrid";
import { useFiles } from "@/context/FilesContext";

export default function Trash() {
  const { fetchFiles } = useFiles();

  useEffect(() => {
    document.title = "Trash - Santhiya Drive";
    fetchFiles("trash");
  }, [fetchFiles]);
  
  return <FileGrid view="trash" />;
}
