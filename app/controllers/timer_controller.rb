class TimerController < ApplicationController
  def index
  end
  
  def download
    filename = params[:filename]
    file_path = Rails.root.join('public', 'downloads', filename)
    
    if File.exist?(file_path)
      send_file file_path, 
                filename: filename,
                type: 'application/x-apple-diskimage',
                disposition: 'attachment'
    else
      render plain: 'File not found', status: 404
    end
  end
  
  def download_page
    # Optional: dedicated download page
    redirect_to root_path
  end
end
