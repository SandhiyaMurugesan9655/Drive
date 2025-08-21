import { useEffect } from "react";
import { FileGrid } from "@/components/FileGrid";
import { useFiles } from "@/context/FilesContext";

export default function MyDrive() {
  const { fetchFiles } = useFiles();

  useEffect(() => {
    document.title = "My Drive - Santhiya Drive";
    fetchFiles("my-drive");
  }, [fetchFiles]);
  
  return <FileGrid view="my-drive" />;
}
