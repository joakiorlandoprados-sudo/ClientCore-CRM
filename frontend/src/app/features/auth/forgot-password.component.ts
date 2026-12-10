import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-forgot-password',
  template: `
    <div class="forgot-password-container">
      <h2>Forgot Password</h2>
      <p>Enter your email address to receive a password reset link.</p>
      <form [formGroup]="forgotForm" (ngSubmit)="onSubmit()">
        <div class="form-group">
          <label for="email">Email:</label>
          <input
            type="email"
            id="email"
            formControlName="email"
            [class.is-invalid]="forgotForm.get('email')?.invalid && forgotForm.get('email')?.touched"
          >
          <div *ngIf="forgotForm.get('email')?.invalid && forgotForm.get('email')?.touched" class="invalid-feedback">
            Please enter a valid email address.
          </div>
        </div>
        <button type="submit" class="btn btn-primary" [disabled]="forgotForm.invalid">
          Send Reset Link
        </button>
      </form>
      <div *ngIf="message" class="alert alert-info mt-3">
        {{ message }}
      </div>
      <div *ngIf="error" class="alert alert-danger mt-3">
        {{ error }}
      </div>
    </div>
  `,
  styles: [`
    .forgot-password-container {
      max-width: 400px;
      margin: 2rem auto;
      padding: 2rem;
      border-radius: 8px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    .form-group {
      margin-bottom: 1.5rem;
    }
    label {
      display: block;
      margin-bottom: 0.5rem;
      font-weight: bold;
    }
    input {
      width: 100%;
      padding: 0.75rem;
      border: 1px solid #ddd;
      border-radius: 4px;
      font-size: 1rem;
      box-sizing: border-box;
    }
    input.is-invalid {
      border-color: #dc3545;
    }
    .invalid-feedback {
      color: #dc3545;
      font-size: 0.875rem;
      margin-top: 0.25rem;
    }
    .btn {
      width: 100%;
      padding: 0.75rem;
      background-color: #007bff;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 1rem;
    }
    .btn:disabled {
      background-color: #cccccc;
      cursor: not-allowed;
    }
    .btn:hover:not(:disabled) {
      background-color: #0056b3;
    }
    .alert {
      padding: 1rem;
      border-radius: 4px;
      margin-top: 1rem;
    }
    .alert-info {
      background-color: #d1ecf1;
      color: #0c5460;
      border: 1px solid #bee5eb;
    }
    .alert-danger {
      background-color: #f8d7da;
      color: #721c24;
      border: 1px solid #f5c6cb;
    }
  `]
})
export class ForgotPasswordComponent {
  forgotForm: FormGroup;
  message: string | null = null;
  error: string | null = null;
  isSubmitting = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.forgotForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });
  }

  onSubmit(): void {
    if (this.forgotForm.invalid) {
      return;
    }

    this.isSubmitting = true;
    this.error = null;
    this.message = null;

    this.authService.forgotPassword({ email: this.forgotForm.get('email')!.value }).subscribe({
      next: (response) => {
        this.message = response.message;
        this.isSubmitting = false;

        // Show dev token in development mode (for testing)
        if ((response as any).devResetToken) {
          console.log('Development reset token:', (response as any).devResetToken);
          alert(`Development reset token: ${(response as any).devResetToken}`);
        }
      },
      error: (err) => {
        this.error = err.error?.message || 'An error occurred. Please try again.';
        this.isSubmitting = false;
      }
    });
  }
}