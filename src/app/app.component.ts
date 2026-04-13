import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpEventType } from '@angular/common/http';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  selectedFile: File | null = null;
  password = '';
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  constructor(private http: HttpClient) {}

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      if (file.type !== 'application/pdf') {
        this.errorMessage = 'Please select a valid PDF file.';
        this.selectedFile = null;
        return;
      }
      this.selectedFile = file;
      this.errorMessage = '';
      this.successMessage = '';
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type !== 'application/pdf') {
        this.errorMessage = 'Please drop a valid PDF file.';
        return;
      }
      this.selectedFile = file;
      this.errorMessage = '';
      this.successMessage = '';
    }
  }

  clearFile(): void {
    this.selectedFile = null;
    this.errorMessage = '';
    this.successMessage = '';
  }

  decrypt(): void {
    if (!this.selectedFile) {
      this.errorMessage = 'Please select a PDF file.';
      return;
    }
    if (!this.password) {
      this.errorMessage = 'Please enter the PDF password.';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const formData = new FormData();
    formData.append('file', this.selectedFile);
    formData.append('password', this.password);

    this.http.post('http://localhost:3000/api/decrypt', formData, {
      responseType: 'blob',
      observe: 'response'
    }).subscribe({
      next: (response) => {
        this.isLoading = false;
        const blob = response.body!;
        const filename = this.getFilename(response.headers.get('content-disposition'))
          || this.selectedFile!.name.replace('.pdf', '_decrypted.pdf');
        this.downloadBlob(blob, filename);
        this.successMessage = `Successfully decrypted! Downloading "${filename}"...`;
        this.password = '';
      },
      error: (err) => {
        this.isLoading = false;
        if (err.status === 0) {
          this.errorMessage = 'Cannot reach the API server. Make sure localhost:3000 is running.';
        } else if (err.status === 401 || err.status === 403) {
          this.errorMessage = 'Incorrect password. Please try again.';
        } else {
          this.errorMessage = `Error ${err.status}: Failed to decrypt the PDF.`;
        }
      }
    });
  }

  private getFilename(contentDisposition: string | null): string {
    if (!contentDisposition) return '';
    const match = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
    return match ? match[1].replace(/['"]/g, '') : '';
  }

  private downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}
