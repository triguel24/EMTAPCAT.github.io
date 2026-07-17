import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { FirebaseService } from './firebase.service';

export interface User {
  username: string;
  name: string;
  role: 'normal' | 'administrador';
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$: Observable<User | null> = this.currentUserSubject.asObservable();

  private usersKey = 'emtapeca_users';
  private defaultUsers = [
    { username: 'admin', password: '123', name: 'Administrador Tavárez', role: 'administrador' },
    { username: 'user', password: '123', name: 'Juan Pérez (Vendedor)', role: 'normal' }
  ];

  constructor(private firebaseService: FirebaseService) {
    // Initialize default users if none exist in localStorage
    if (!localStorage.getItem(this.usersKey)) {
      localStorage.setItem(this.usersKey, JSON.stringify(this.defaultUsers));
    }
    
    // Check if session exists
    const savedSession = localStorage.getItem('emtapeca_session');
    if (savedSession) {
      this.currentUserSubject.next(JSON.parse(savedSession));
    }

    // Try to sync on startup if enabled
    if (this.firebaseService.config.enabled) {
      this.syncWithFirebase().catch(err => {
        console.warn('Initial sync failed on startup:', err);
      });
    }
  }

  get currentUser(): User | null {
    return this.currentUserSubject.value;
  }

  getUsers(): any[] {
    return JSON.parse(localStorage.getItem(this.usersKey) || '[]');
  }

  login(username: string, password: string): boolean {
    const users = this.getUsers();
    const foundUser = users.find(
      (u: any) => u.username.toLowerCase() === username.toLowerCase() && u.password === password
    );
    
    if (foundUser) {
      const sessionUser: User = {
        username: foundUser.username,
        name: foundUser.name,
        role: foundUser.role
      };
      localStorage.setItem('emtapeca_session', JSON.stringify(sessionUser));
      this.currentUserSubject.next(sessionUser);
      return true;
    }
    return false;
  }

  logout() {
    localStorage.removeItem('emtapeca_session');
    this.currentUserSubject.next(null);
  }

  addUser(username: string, name: string, role: 'normal' | 'administrador', password?: string): boolean {
    const users = this.getUsers();
    if (users.some((u: any) => u.username.toLowerCase() === username.toLowerCase())) {
      return false; // User already exists
    }
    
    users.push({
      username: username.toLowerCase(),
      password: password || '123',
      name,
      role
    });
    
    localStorage.setItem(this.usersKey, JSON.stringify(users));

    if (this.firebaseService.config.enabled) {
      this.saveToFirebase().catch(err => {
        console.error('Failed to sync new user to Firebase:', err);
      });
    }
    
    return true;
  }

  async syncWithFirebase() {
    try {
      const data = await this.firebaseService.pullData();
      if (data) {
        if (data.users) {
          // Filter out default users from the remote list just in case
          const remoteExtraUsers = data.users.filter(
            (u: any) => u.username.toLowerCase() !== 'admin' && u.username.toLowerCase() !== 'user'
          );
          // Consolidate local default users and remote users
          const consolidated = [...this.defaultUsers, ...remoteExtraUsers];
          localStorage.setItem(this.usersKey, JSON.stringify(consolidated));
        }
        if (data.products) {
          localStorage.setItem('emtapeca_products', JSON.stringify(data.products));
        }
      }
    } catch (error) {
      console.error('Error syncing auth with firebase:', error);
      throw error;
    }
  }

  async saveToFirebase() {
    try {
      const users = this.getUsers();
      const extraUsers = users.filter(
        (u: any) => u.username.toLowerCase() !== 'admin' && u.username.toLowerCase() !== 'user'
      );
      const products = JSON.parse(localStorage.getItem('emtapeca_products') || '[]');
      await this.firebaseService.pushData(products, extraUsers);
    } catch (error) {
      console.error('Error pushing data to firebase:', error);
      throw error;
    }
  }
}

