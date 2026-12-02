import { useRef } from "react";
import { UploadCloud } from "lucide-react";
export default function DocumentDropzone({
  onFiles,
}: {
  onFiles: (files: File[]) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="upload-zone" onClick={() => ref.current?.click()}>
      <input
        ref={ref}
        hidden
        type="file"
        multiple
        accept=".pdf,.doc,.docx,.txt"
        onChange={(e) => e.target.files && onFiles(Array.from(e.target.files))}
      />
      <UploadCloud size={25} />
      <h3>Drop files here or browse files</h3>
      <p>PDF, DOCX or TXT · Max 25 MB</p>
    </div>
  );
}
