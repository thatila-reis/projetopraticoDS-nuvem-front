import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DataService } from '../../data.service';
import { dataServiceStub } from '../../testing/data-service.stub';

import { Apartamentos } from './apartamentos';

describe('Apartamentos', () => {
  let component: Apartamentos;
  let fixture: ComponentFixture<Apartamentos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Apartamentos],
      providers: [provideRouter([]), { provide: DataService, useValue: dataServiceStub }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Apartamentos);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
