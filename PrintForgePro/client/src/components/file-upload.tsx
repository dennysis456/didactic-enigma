import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface FileUploadProps {
  files: File[];
  onFilesChange: (files: File[]) => void;
  accept?: string;
  maxSize?: number;
  maxFiles?: number;
  "data-testid"?: string;
}

export default function FileUpload({
  files,
  onFilesChange,
  accept = ".stl,.obj,.3mf,.ply",
  maxSize = 50 * 1024 * 1024, // 50MB
  maxFiles = 10,
  "data-testid": testId = "file-upload"
}: FileUploadProps) {
  const { toast } = useToast();
  const [isDragging, setIsDragging] = useState(false);

  const validateFile = (file: File): boolean => {
    // Check file size
    if (file.size > maxSize) {
      toast({
        title: "File Too Large",
        description: `${file.name} is larger than ${Math.round(maxSize / (1024 * 1024))}MB`,
        variant: "destructive",
      });
      return false;
    }

    // Check file type
    const allowedExtensions = accept.split(',').map(ext => ext.trim().toLowerCase());
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
    
    if (!allowedExtensions.includes(fileExtension)) {
      toast({
        title: "Invalid File Type",
        description: `${file.name} is not a supported file type. Allowed: ${accept}`,
        variant: "destructive",
      });
      return false;
    }

    return true;
  };

  const handleFiles = useCallback((newFiles: FileList | File[]) => {
    const fileArray = Array.from(newFiles);
    const validFiles: File[] = [];

    for (const file of fileArray) {
      if (validateFile(file)) {
        // Check for duplicates
        const isDuplicate = files.some(existingFile => 
          existingFile.name === file.name && existingFile.size === file.size
        );
        
        if (!isDuplicate) {
          validFiles.push(file);
        } else {
          toast({
            title: "Duplicate File",
            description: `${file.name} is already uploaded`,
            variant: "destructive",
          });
        }
      }
    }

    const totalFiles = files.length + validFiles.length;
    if (totalFiles > maxFiles) {
      toast({
        title: "Too Many Files",
        description: `Maximum ${maxFiles} files allowed`,
        variant: "destructive",
      });
      return;
    }

    if (validFiles.length > 0) {
      onFilesChange([...files, ...validFiles]);
      toast({
        title: "Files Added",
        description: `${validFiles.length} file(s) uploaded successfully`,
      });
    }
  }, [files, onFilesChange, maxFiles, maxSize, accept, toast]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const droppedFiles = e.dataTransfer.files;
    handleFiles(droppedFiles);
  }, [handleFiles]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
  }, [handleFiles]);

  const removeFile = useCallback((index: number) => {
    const newFiles = files.filter((_, i) => i !== index);
    onFilesChange(newFiles);
    toast({
      title: "File Removed",
      description: "File has been removed from upload queue",
    });
  }, [files, onFilesChange, toast]);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-4" data-testid={testId}>
      {/* Drop Zone */}
      <div
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          isDragging
            ? 'border-primary bg-primary/5'
            : 'border-border hover:border-primary'
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        data-testid="drop-zone"
      >
        <div className="mx-auto w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
          <i className="fas fa-cloud-upload-alt text-primary text-2xl"></i>
        </div>
        <p className="text-lg font-medium text-card-foreground mb-2">
          Drop your files here or click to browse
        </p>
        <p className="text-sm text-muted-foreground mb-4">
          Supported formats: {accept.replace(/\./g, '').toUpperCase()} (Max {Math.round(maxSize / (1024 * 1024))}MB per file)
        </p>
        <input
          type="file"
          multiple
          accept={accept}
          className="hidden"
          id="file-upload-input"
          onChange={handleFileInput}
          data-testid="file-input"
        />
        <Button
          type="button"
          onClick={() => document.getElementById('file-upload-input')?.click()}
          data-testid="button-select-files"
        >
          Select Files
        </Button>
      </div>

      {/* Uploaded Files List */}
      {files.length > 0 && (
        <div className="space-y-2" data-testid="uploaded-files-list">
          <h4 className="font-medium text-card-foreground">Uploaded Files ({files.length})</h4>
          {files.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              className="flex items-center justify-between p-3 bg-muted rounded-lg"
              data-testid={`uploaded-file-${index}`}
            >
              <div className="flex items-center space-x-3">
                <i className="fas fa-cube text-primary"></i>
                <div>
                  <span className="text-sm font-medium text-card-foreground" data-testid={`file-name-${index}`}>
                    {file.name}
                  </span>
                  <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                    <span data-testid={`file-size-${index}`}>{formatFileSize(file.size)}</span>
                    <span>•</span>
                    <span data-testid={`file-type-${index}`}>
                      {file.name.split('.').pop()?.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => removeFile(index)}
                className="text-destructive hover:text-destructive/80"
                data-testid={`button-remove-file-${index}`}
              >
                <i className="fas fa-times"></i>
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
