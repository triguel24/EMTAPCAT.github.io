import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, firstValueFrom, Observable } from 'rxjs';

export interface FirebaseConfig {
  enabled: boolean;
  bucketName: string; // Keeps backwards compatibility
  fileName: string; // Keeps backwards compatibility
  apiKey: string; // Keeps backwards compatibility
}

export interface DatabaseData {
  products: any[];
  users: any[];
}

export type ConnectionStatus = 'connected' | 'disconnected' | 'error';

@Injectable({
  providedIn: 'root'
})
export class FirebaseService {
  private configKey = 'emtapeca_firebase_config';
  private defaultConfig: FirebaseConfig = {
    enabled: true,
    bucketName: 'emtacapt.appspot.com',
    fileName: 'database.json',
    apiKey: ''
  };

  // Service Account credentials
  private serviceAccount = {
    "type": "service_account",
    "project_id": "emtacapt",
    "private_key_id": "55005d349a05ed90f79ee81b1eb0fc9156158baf",
    "private_key": "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQCsDilpSPOu0Zu0\nEaAn8C4WbdVW4xvYOWoouutx3kBZ/SWdAE0SMmsJ9CE6/Rc2/lXdsmWf3eRv0OqN\ngHtzZJQ1FeEgbFOLF8iX1v8JN3foAP1uZs5qlZ6IBHdYojNutwPwOQ4SecBwRyFL\nxlrMI99ZP2ik/L1pmBKescZEkQdL9n1KU/Uvu4d6ZnIoiEqZDty2sWXfo39JiR1B\nWayjFg7a2/Mdlk37AJ5rZ9YxJn3zIDfjIeKrI45eMMtGOXyyCYOGSiKzw3ifUaE3\nfHiXtySFHUfm7aQc4u15mtVHtmelKHcY8hDCvAgm+bm4AzPbeDT8zViFJt4tupkZ\nd8KXC/c9AgMBAAECggEAG7Bvw6zk4qaDC1im0KablCp64e/MxGCBECr8xyeAbbsK\nuZiZzqrkhQaP7oFaohQOV45lQnQgVkpl5P3fYDO4kk6CG4izbTgXpTAJfT87AdBe\n+Mx8vbR0felSF6aK5m93p8pW1GxZpvgbiKlUZXQEdsV4nsy54uuBW566jMBWT0gJ\nTCQXFmfkERrAWv1fgPCJGgl4OwDEtDE6IU8Rsufwri2ITqPb/LWJ7EWr7/+Iqw3P\nWQWQk1f8M1BxW50IEb5FiwKx9q+Jaj657isL7mY+aP1mOitxnLlbFRwWGrxf3djv\nOeuDIdSE/hRn7SZUXdQFD/ZuFlNC7nNYbJkgjepXwQKBgQDZV8cWOa2ElomnPGPd\nL7nytWMYiVX2hfBmauais2cQVBqkAIrnlh4+5UeOtSElkk5ZpmbRezfVOw3+1kEv\n6BeDsnqTX8A8h9akhXSzq5Rbc6uEuKDvPRURySPYunJn2tMV3MB4I+mXVB1Fw3b0\nRxqc4hmKQjL96oVxpjLLm3bcjQKBgQDKqFDv5CRta91W+tufbdhroSx1w2grBn4g\n0mQcdOYUASe59LlklYmYDwgfik5KpmvRTd59fhBirApXDh5qSQCnISksgaHmfRSz\nCBODvY2Wk3nKkfIHzwIrb9LT5mf6+qPmISkl7OocSv/XgbvPPlXOLvUxr9RpswX+\n/V2MhfxRcQKBgQCj22KUJf3kpR24gHYFrtKw4gGI4Rl3F3mrrVKePUUpcU74cBRJ\DstUvcUaGQKZcdkyC5seuZfZYYFmrB9PP9pihq+U5i5nND4loRvfzS63V9hq4ksq\nstFsrEkjP0W7eKWFqP1OVjzowxiinP/UoLq2plt8+fW5qxLaIOPQzy9ojQKBgDYL\n6XnwuB5Oc/ssb8H3A47AryDA+ljvJFgQhA5qxqlzHWskbwT6NHXPHHV85yBVfc+W\nGs4Q/sGx7BgHdekWiwwHdfmeoNTdatXMQ5gQx1/u+L4jag7XEFcRPYKxoe13Rpqr\nIVQx+MWO4uhQewvsLeoM7+tOXzHJQsIcRASj/wShAoGAW8cagL1jwBK0agAZYQzc\noqK3EOOKmsOIkHTvQo0Ter87PgOsj9xhjqt4P4xXC7vMl+LHg3I/hG50PQvDNf9n\naFznUUVk45BdJHLERv7gTw+qaQkbFY2b/KH8oZUs7Vq/zUfxztOqtWousnESWF9b\nmwRbiqaXBLhfofnAe0wx0jw=\n-----END PRIVATE KEY-----\n",
    "client_email": "firebase-adminsdk-fbsvc@emtacapt.iam.gserviceaccount.com",
    "client_id": "100415338534798948775"
  };

  private cachedToken: string | null = null;
  private tokenExpiry: number = 0;

  private configSubject = new BehaviorSubject<FirebaseConfig>(this.defaultConfig);
  public config$ = this.configSubject.asObservable();

  private connectionStatusSubject = new BehaviorSubject<ConnectionStatus>('disconnected');
  public connectionStatus$ = this.connectionStatusSubject.asObservable();

  constructor(private http: HttpClient) {
    this.loadConfig();
  }

  get config(): FirebaseConfig {
    return this.configSubject.value;
  }

  get connectionStatus(): ConnectionStatus {
    return this.connectionStatusSubject.value;
  }

  private loadConfig() {
    const saved = localStorage.getItem(this.configKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.bucketName === 'emtapeca-catalogo.appspot.com') {
          parsed.bucketName = 'emtacapt.appspot.com';
          localStorage.setItem(this.configKey, JSON.stringify(parsed));
        }
        this.configSubject.next(parsed);
        if (parsed.enabled) {
          this.connectionStatusSubject.next('connected');
        } else {
          this.connectionStatusSubject.next('disconnected');
        }
      } catch (e) {
        this.configSubject.next(this.defaultConfig);
        this.connectionStatusSubject.next('connected');
      }
    } else {
      localStorage.setItem(this.configKey, JSON.stringify(this.defaultConfig));
      this.configSubject.next(this.defaultConfig);
      this.connectionStatusSubject.next('connected');
    }
  }

  saveConfig(newConfig: FirebaseConfig) {
    localStorage.setItem(this.configKey, JSON.stringify(newConfig));
    this.configSubject.next(newConfig);
    if (!newConfig.enabled) {
      this.connectionStatusSubject.next('disconnected');
    } else {
      this.connectionStatusSubject.next('connected');
    }
  }

  // Generate OAuth2 access token for Datastore/Firestore scope
  async getAccessToken(): Promise<string> {
    const now = Math.floor(Date.now() / 1000);
    if (this.cachedToken && now < this.tokenExpiry - 60) {
      return this.cachedToken;
    }

    try {
      const jwt = await this.generateJWT();
      const body = new URLSearchParams();
      body.set('grant_type', 'urn:ietf:params:oauth:grant-type:jwt-bearer');
      body.set('assertion', jwt);

      const response: any = await firstValueFrom(
        this.http.post('https://oauth2.googleapis.com/token', body.toString(), {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          }
        })
      );

      this.cachedToken = response.access_token;
      this.tokenExpiry = now + (response.expires_in || 3600);
      return this.cachedToken!;
    } catch (error) {
      console.error('Failed to get OAuth2 access token for Firestore:', error);
      throw new Error('Error al autenticar con la cuenta de servicio de Firebase');
    }
  }

  private async generateJWT(): Promise<string> {
    const header = { alg: 'RS256', typ: 'JWT' };
    const now = Math.floor(Date.now() / 1000);
    const payload = {
      iss: this.serviceAccount.client_email,
      // Request access scope for Cloud Datastore/Firestore
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now
    };

    const base64UrlEncode = (str: string) => {
      return btoa(str)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
    };

    const arrayBufferToBase64Url = (buffer: ArrayBuffer) => {
      const bytes = new Uint8Array(buffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      return btoa(binary)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
    };

    const headerStr = base64UrlEncode(JSON.stringify(header));
    const payloadStr = base64UrlEncode(JSON.stringify(payload));
    const dataToSign = `${headerStr}.${payloadStr}`;

    const pem = this.serviceAccount.private_key;
    const pemHeader = "-----BEGIN PRIVATE KEY-----";
    const pemFooter = "-----END PRIVATE KEY-----";
    const pemBody = pem
      .replace(pemHeader, '')
      .replace(pemFooter, '')
      .replace(/\s/g, '');

    const binaryKey = Uint8Array.from(atob(pemBody), c => c.charCodeAt(0));

    const cryptoKey = await window.crypto.subtle.importKey(
      'pkcs8',
      binaryKey.buffer,
      {
        name: 'RSASSA-PKCS1-v1_5',
        hash: { name: 'SHA-256' }
      },
      false,
      ['sign']
    );

    const enc = new TextEncoder();
    const signatureBuffer = await window.crypto.subtle.sign(
      'RSASSA-PKCS1-v1_5',
      cryptoKey,
      enc.encode(dataToSign)
    );

    const signatureStr = arrayBufferToBase64Url(signatureBuffer);
    return `${dataToSign}.${signatureStr}`;
  }

  // Map JS object to Firestore document fields structure
  private mapToFirestoreFields(obj: any): any {
    const fields: any = {};
    for (const key of Object.keys(obj)) {
      const val = obj[key];
      if (val === undefined || val === null) {
        continue;
      }
      if (typeof val === 'string') {
        fields[key] = { stringValue: val };
      } else if (typeof val === 'number') {
        fields[key] = { doubleValue: val };
      } else if (typeof val === 'boolean') {
        fields[key] = { booleanValue: val };
      }
    }
    return fields;
  }

  // Map Firestore fields structure back to normal JS object
  private mapFromFirestoreFields(fields: any): any {
    const result: any = {};
    if (!fields) return result;
    
    for (const key of Object.keys(fields)) {
      const valObj = fields[key];
      if (valObj.stringValue !== undefined) {
        result[key] = valObj.stringValue;
      } else if (valObj.doubleValue !== undefined) {
        result[key] = Number(valObj.doubleValue);
      } else if (valObj.integerValue !== undefined) {
        result[key] = Number(valObj.integerValue);
      } else if (valObj.booleanValue !== undefined) {
        result[key] = valObj.booleanValue;
      }
    }
    return result;
  }

  // Retrieve all documents in a collection
  private async getCollectionDocuments(collectionId: string): Promise<any[]> {
    const token = await this.getAccessToken();
    const url = `https://firestore.googleapis.com/v1/projects/${this.serviceAccount.project_id}/databases/(default)/documents/${collectionId}`;
    
    try {
      const response: any = await firstValueFrom(
        this.http.get(url, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      );
      
      const docs = response.documents || [];
      return docs.map((doc: any) => {
        // Extract the document ID from the document name path
        const docId = doc.name.substring(doc.name.lastIndexOf('/') + 1);
        return {
          id: docId,
          ...this.mapFromFirestoreFields(doc.fields)
        };
      });
    } catch (error: any) {
      // 404 means collection is empty/doesn't exist yet, return empty list
      if (error.status === 404) {
        return [];
      }
      throw error;
    }
  }

  // Save/Update a document using PATCH
  private async saveDocument(collectionId: string, docId: string, data: any): Promise<any> {
    const token = await this.getAccessToken();
    const url = `https://firestore.googleapis.com/v1/projects/${this.serviceAccount.project_id}/databases/(default)/documents/${collectionId}/${docId}`;
    const firestoreDoc = {
      fields: this.mapToFirestoreFields(data)
    };

    return firstValueFrom(
      this.http.patch(url, firestoreDoc, {
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        }
      })
    );
  }

  // Delete a document
  private async deleteDocument(collectionId: string, docId: string): Promise<any> {
    const token = await this.getAccessToken();
    const url = `https://firestore.googleapis.com/v1/projects/${this.serviceAccount.project_id}/databases/(default)/documents/${collectionId}/${docId}`;
    
    return firstValueFrom(
      this.http.delete(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
    );
  }

  async testConnection(configToCheck: FirebaseConfig): Promise<{ success: boolean; message: string }> {
    if (!configToCheck.enabled) {
      return { success: false, message: 'La conexión está desactivada en la configuración.' };
    }

    try {
      const token = await this.getAccessToken();
      // Test by loading the list of databases or root documents
      const url = `https://firestore.googleapis.com/v1/projects/${this.serviceAccount.project_id}/databases/(default)/documents`;
      
      await firstValueFrom(
        this.http.get(url, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      );
      return { success: true, message: '¡Conexión establecida con éxito a Cloud Firestore!' };
    } catch (error: any) {
      let errorMsg = 'Error al conectar con Cloud Firestore. ';
      if (error.status === 403) {
        errorMsg += 'Acceso denegado (403). Asegúrate de que Cloud Firestore esté activado en tu consola de Firebase.';
      } else if (error.status === 404) {
        errorMsg += 'Proyecto no encontrado (404). Verifica que el ID de proyecto sea correcto.';
      } else if (error.status === 0) {
        errorMsg += 'Error de red o CORS. Verifica tu conexión a internet.';
      } else {
        errorMsg += `Código de estado: ${error.status || 'desconocido'}. Mensaje: ${error.message}`;
      }
      return { success: false, message: errorMsg };
    }
  }

  async pullData(): Promise<DatabaseData> {
    if (!this.config.enabled) {
      this.connectionStatusSubject.next('disconnected');
      throw new Error('Conexión desactivada por el administrador');
    }
    
    try {
      // Pull both products and users from Firestore in parallel
      const [products, users] = await Promise.all([
        this.getCollectionDocuments('products'),
        this.getCollectionDocuments('users')
      ]);

      this.connectionStatusSubject.next('connected');
      
      // Map Firestore document ID back to 'username' property for users
      const mappedUsers = users.map(u => ({
        username: u.id,
        ...u
      }));

      return { products, users: mappedUsers };
    } catch (error) {
      this.connectionStatusSubject.next('error');
      throw error;
    }
  }

  async pushData(products: any[], users: any[]): Promise<boolean> {
    if (!this.config.enabled) {
      this.connectionStatusSubject.next('disconnected');
      return false;
    }

    try {
      // Sync products:
      // 1. Get currently existing products in Firestore
      const currentRemoteProducts = await this.getCollectionDocuments('products');
      const currentRemoteProductIds = currentRemoteProducts.map(p => p.id);
      const newProductIds = products.map(p => p.id);

      // 2. Delete products that were removed locally
      const productsToDelete = currentRemoteProductIds.filter(id => !newProductIds.includes(id));
      await Promise.all(productsToDelete.map(id => this.deleteDocument('products', id)));

      // 3. Save/Update products
      await Promise.all(products.map(p => {
        // Exclude the 'id' field from fields payload as it becomes the document ID
        const { id, ...data } = p;
        return this.saveDocument('products', id, data);
      }));

      // Sync users:
      // 1. Get currently existing users in Firestore
      const currentRemoteUsers = await this.getCollectionDocuments('users');
      const currentRemoteUsernames = currentRemoteUsers.map(u => u.id);
      const newUsernames = users.map(u => u.username);

      // 2. Delete users that were removed locally
      const usersToDelete = currentRemoteUsernames.filter(username => !newUsernames.includes(username));
      await Promise.all(usersToDelete.map(username => this.deleteDocument('users', username)));

      // 3. Save/Update users
      await Promise.all(users.map(u => {
        const { username, ...data } = u;
        return this.saveDocument('users', username.toLowerCase(), data);
      }));

      this.connectionStatusSubject.next('connected');
      return true;
    } catch (error) {
      this.connectionStatusSubject.next('error');
      throw error;
    }
  }
}
