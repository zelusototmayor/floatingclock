Rails.application.routes.draw do
  # Define your application routes per the DSL in https://guides.rubyonrails.org/routing.html

  # Reveal health status on /up that works for load balancer and uptime monitors
  get "up" => "rails/health#show", as: :rails_health_check

  # Download routes
  get "downloads/:filename", to: "timer#download", as: :download_file
  get "download", to: "timer#download_page"

  # Defines the root path route ("/")
  root "timer#index"
end
