import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { Router } from '@angular/router';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-reset-password',
  template: `
    <div class="reset-password-container">
      <h2>Reset Password</h2>
      <p>Enter your new password below.</p>
      <form [formGroup]="resetForm" (ngSubmit)="onSubmit()">
        <div class="form-group">
          <label for="token">Reset Token:</label>
          <input
            type="text"
            id="token"
            formControlName="token"
            [class.is-invalid]="resetForm.get('token')?.invalid && resetForm.get('token')?.touched"
          >
          <div *ngIf="resetForm.get('token')?.invalid && resetForm.get('token')?.touched" class="invalid-feedback">
            Please enter your reset token.
          </div>
        </div>
        <div class="form-group">
          <label for="password">New Password:</label>
          <input
            type="password"
            id="password"
            formControlName="password"
            [class.is-invalid]="resetForm.get('password')?.invalid && resetForm.get('password')?.touched"
          >
          <div *ngIf="resetForm.get('password')?.invalid && resetForm.get('password')?.touched" class="invalid-feedback">
            Password must be at least 8 characters long.
          </div>
        </div>
        <button type="submit" class="btn btn-primary" [disabled]="resetForm.invalid">
          Reset Password
        </button>
      </form>
      <div *ngIf="message" class="alert alert-success mt-3">
        {{ message }}
      </div>
      <div *ngIf="error" class="alert alert-danger mt-3">
        {{ error }}
      </div>
      <div *ngIf="isSubmitting" class="text-center mt-3">
        <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
        Resetting password...
      </div>
    </div>
  `,
  styles: [`
    .reset-password-container {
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
      background-color: #28a745;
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
      background-color: #218838;
    }
    .alert {
      padding: 1rem;
      border-radius: 4px;
      margin-top: 1rem;
    }
    .alert-success {
      background-color: #d4edda;
      color: #155724;
      border: 1px solid #c3e6cb;
    }
    .alert-danger {
      background-color: #f8d7da;
      color: #721c24;
      border: 1px solid #f5c6cb;
    }
    .spinner-border {
      width: 1rem;
      height: 1rem;
    }
  `]
})
export class ResetPasswordComponent {
  resetForm: FormGroup;
  message: string | null = null;
  error: string | null = null;
  isSubmitting = false;
  token: string | null = null;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.resetForm = this.fb.group({
      token: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(8)]]
    });

    // Get token from route parameters (if provided via email link)
    this.route.queryParams.subscribe(params => {
      this.token = params['token'] || null;
      if (this.token) {
        this.resetForm.patchValue({ token: this.token });
      }
    });
  }

  onSubmit(): void {
    if (this.resetForm.invalid) {
      return;
    }

    this.isSubmitting = true;
    this.error = null;
    this.message = null;

    this.authService.resetPassword({
      token: this.resetForm.get('token')!.value,
      password: this.resetForm.get('password')!.value
    }).subscribe({
      next: (response) => {
        this.message = 'Password has been reset successfully. You can now log in with your new password.';
        this.isSubmitting = false;

        // Redirect to login after a short delay
        setTimeout(() => {
          this.router.navigate(['/auth/login']);
        }, 2000);
      },
      error: (err) => {
        this.error = err.error?.message || 'An error occurred. Please try again.';
        this.isSubmitting = false;
      }
    });
  }
}